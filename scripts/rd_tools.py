"""Ferramentas RD Station, sem dependencias. Nenhuma chamada real por padrao."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, build_opener, HTTPRedirectHandler

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://api.rd.services"


def load_env(path: Path) -> dict[str, str]:
    values = {}
    if path.exists():
        for raw in path.read_text(encoding="utf-8-sig").splitlines():
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            if "=" not in line:
                raise ValueError("Linha invalida no .env; use CHAVE=valor.")
            key, value = line.split("=", 1)
            key, value = key.strip(), value.strip()
            if not re.fullmatch(r"[A-Z][A-Z0-9_]*", key):
                raise ValueError("Chave invalida no .env.")
            if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
                value = value[1:-1]
            values[key] = value
    return {**values, **os.environ}


def php_export(command: str, fixture: str | None = None) -> object:
    args = ["php", str(ROOT / "scripts/rd_payload.php"), command]
    if fixture:
        args.append(fixture)
    result = subprocess.run(args, cwd=ROOT, capture_output=True, check=False)
    if result.returncode:
        raise ValueError("O PHP nao conseguiu gerar o payload. Execute php scripts/rd_payload.php para diagnosticar.")
    return json.loads(result.stdout.decode("utf-8-sig"))


class APIError(Exception):
    def __init__(self, status: int, operation: str = "", detail: str = ""):
        self.status = status
        context = f" em {operation}" if operation else ""
        super().__init__(f"RD retornou HTTP {status}{context}{detail}; nenhum segredo ou corpo de resposta foi exibido.")


def field_error_detail(error: HTTPError) -> str:
    """Emite somente categorias fixas, sem copiar texto retornado pelo RD."""
    try:
        body = error.read(8192).decode("utf-8", errors="replace").lower()
    except OSError:
        return ""
    attributes = ("api_identifier", "data_type", "presentation_type", "name", "label", "validation_rules")
    mentioned = [attribute for attribute in attributes if re.search(rf"\b{attribute}\b", body)]
    if re.search(r"already exists|already been taken|duplicate|j[aá] existe", body):
        mentioned.append("possível duplicidade")
    if re.search(r"limit reached|maximum number of|limite atingido", body):
        mentioned.append("possível limite de campos")
    return f" (indícios na resposta: {', '.join(mentioned)})" if mentioned else " (sem detalhe reconhecido)"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, msg, headers, newurl):
        return None


class RDClient:
    def __init__(self, token: str):
        if not token:
            raise ValueError("Preencha RD_ACCESS_TOKEN no .env com um token OAuth, nao uma API key.")
        self.token = token
        self.opener = build_opener(NoRedirect())

    def request(self, method: str, path: str, payload=None):
        if not path.startswith("/platform/"):
            raise ValueError("Endpoint nao permitido.")
        body = None if payload is None else json.dumps(payload, ensure_ascii=False).encode("utf-8")
        request = Request(BASE + path, data=body, method=method, headers={"Authorization": "Bearer " + self.token, "Content-Type": "application/json", "Accept": "application/json"})
        try:
            with self.opener.open(request, timeout=30) as response:
                content = response.read(2_000_000)
                return json.loads(content.decode("utf-8")) if content else {}
        except HTTPError as error:
            endpoint = "/platform/contacts/email:<omitido>" if path.startswith("/platform/contacts/email:") else path
            detail = ""
            if error.code == 400 and method == "POST" and path == "/platform/contacts/fields":
                detail = field_error_detail(error)
            raise APIError(error.code, f"{method} {endpoint}", detail) from None
        except (URLError, TimeoutError):
            raise RuntimeError("Falha de conexao/TLS ou timeout. Nenhuma gravacao sera repetida automaticamente.") from None


def list_fields(client) -> list:
    result = client.request("GET", "/platform/contacts/fields")
    if isinstance(result, list):
        return result
    if isinstance(result, dict) and isinstance(result.get("fields"), list):
        return result["fields"]
    raise ValueError("Formato de listagem de campos nao reconhecido; nao vamos criar campos as cegas.")


def ensure_field(client, definition: dict) -> str:
    existing = next((f for f in list_fields(client) if f.get("api_identifier") == definition["api_identifier"]), None)
    if existing:
        if existing.get("data_type") != definition["data_type"] or existing.get("presentation_type") != definition["presentation_type"]:
            raise ValueError("Campo existente com tipo diferente: " + definition["api_identifier"])
        expected = definition.get("validation_rules", {}).get("valid_options")
        if expected:
            actual = existing.get("validation_rules", {}).get("valid_options", [])
            if {v["value"] for v in actual} != {v["value"] for v in expected}:
                raise ValueError("Opcoes divergentes no campo existente: " + definition["api_identifier"])
        return "existente"
    client.request("POST", "/platform/contacts/fields", definition)
    return "criado"


def read_custom(contact: dict, key: str):
    if key in contact:
        return contact[key]
    if isinstance(contact.get("custom_fields"), dict) and key in contact["custom_fields"]:
        return contact["custom_fields"][key]
    if isinstance(contact.get("contact"), dict):
        return read_custom(contact["contact"], key)
    return None


def text_of_size(summary: str, size: int) -> str:
    if size < len(summary) + 32:
        raise ValueError("Tamanho insuficiente para preservar o resumo e os marcadores.")
    prefix = summary + "\n\nINICIO TESTE UTF-8: ação, indústria, € e 🚀\n"
    suffix = "\nFIM INTEGRAL DO TEXTO FDT"
    if len(prefix) + len(suffix) > size:
        raise ValueError("Tamanho insuficiente para os marcadores.")
    return prefix + "x" * (size - len(prefix) - len(suffix)) + suffix


def verify_text(client, contact_path: str, field: str, expected: str) -> dict:
    client.request("PATCH", contact_path, {field: expected})
    actual = None
    # Apenas leituras sao repetidas para acomodar eventual consistencia da API.
    for attempt in range(4):
        actual = read_custom(client.request("GET", contact_path), field)
        if actual == expected:
            break
        if attempt < 3:
            time.sleep(1)
    return {"characters": len(expected), "utf8_bytes": len(expected.encode("utf-8")), "exact_match": actual == expected, "received_characters": len(actual) if isinstance(actual, str) else None, "sha256_sent": hashlib.sha256(expected.encode()).hexdigest(), "sha256_received": hashlib.sha256(actual.encode()).hexdigest() if isinstance(actual, str) else None}


def require_live(args):
    if not args.live or not args.allow_write:
        raise ValueError("Para gravar no RD, informe --live --allow-write explicitamente.")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["preview", "fields", "probe"], nargs="?", default="preview")
    parser.add_argument("--env", type=Path, default=ROOT / ".env")
    parser.add_argument("--fixture", help="JSON com respostas; por padrao usa apenas dados ficticios.")
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--allow-write", action="store_true")
    parser.add_argument("--sizes", default="2000,4000,8000", help="Tamanhos extras em caracteres Unicode.")
    args = parser.parse_args(argv)
    sample = php_export("summary", args.fixture)
    definitions = php_export("fields")
    if args.command == "preview":
        print(json.dumps({"network": False, "sample_characters": sample["characters"], "sample_utf8_bytes": sample["utf8_bytes"], "fields": [f["api_identifier"] for f in definitions]}, ensure_ascii=False, indent=2))
        return 0
    if not args.live:
        print(json.dumps({"network": False, "definitions": definitions} if args.command == "fields" else {"network": False, "sample_characters": sample["characters"], "sizes": args.sizes, "instruction": "Preencha .env e use --live --allow-write para testar em uma conta dedicada."}, ensure_ascii=False, indent=2))
        return 0
    require_live(args)
    env = load_env(args.env)
    client = RDClient(env.get("RD_ACCESS_TOKEN", ""))
    if args.command == "fields":
        for definition in definitions:
            print(definition["api_identifier"] + ": " + ensure_field(client, definition))
        return 0
    email = env.get("RD_TEST_EMAIL", "")
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
        raise ValueError("Preencha RD_TEST_EMAIL com um endereco dedicado a testes.")
    field = env.get("RD_TEST_FIELD", "cf_fdt_teste_texto")
    if not re.fullmatch(r"cf_fdt_teste_[a-z0-9_]{1,40}", field):
        raise ValueError("O campo do probe deve comecar com cf_fdt_teste_ para nao sobrescrever o resumo de producao.")
    contact_path = "/platform/contacts/email:" + quote(email, safe="")
    try:
        client.request("GET", contact_path)
    except APIError as error:
        if error.status != 404:
            raise
    else:
        raise ValueError("RD_TEST_EMAIL ja existe. Escolha outro email de teste; nenhum contato existente sera alterado.")
    sizes = sorted(set(int(size) for size in args.sizes.split(",")))
    if not sizes or sizes[0] < 1 or sizes[-1] > 100000:
        raise ValueError("Use tamanhos de 1 a 100000 caracteres.")
    # Prepara todos os textos antes de criar campo/contato.
    texts = [sample["summary"]] + [text_of_size(sample["summary"], size) for size in sizes if size >= len(sample["summary"]) + 100]
    test_label = {"pt-BR": "FDT Teste de texto"}
    ensure_field(client, {
        "api_identifier": field,
        "data_type": "STRING",
        "presentation_type": "TEXT_AREA",
        "name": test_label,
        "label": test_label,
    })
    # PATCH por email nao recebe email no body e nao registra evento de conversao.
    client.request("PATCH", contact_path, {"name": "TESTE FDT — validar texto; pode excluir"})
    results = []
    for text in texts:
        try:
            result = verify_text(client, contact_path, field, text)
        except APIError as error:
            if error.status not in (400, 413, 422):
                raise
            result = {"characters": len(text), "exact_match": False, "http_status": error.status}
        results.append(result)
        print(json.dumps(result, ensure_ascii=False))
    success = [r["characters"] for r in results if r["exact_match"]]
    report = {"field": field, "test_summary_characters": sample["characters"], "results": results, "largest_confirmed_size": max(success, default=0), "note": "Maior tamanho testado, nao limite oficial. Conferir tambem a exibicao no RD. Nenhum contato foi excluido."}
    runtime = ROOT / ".runtime"
    runtime.mkdir(exist_ok=True)
    (runtime / "rd-text-probe.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Resultado sem credenciais salvo em .runtime/rd-text-probe.json")
    return 0 if all(r["exact_match"] for r in results) else 1


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (APIError, ValueError, RuntimeError, OSError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(1)
