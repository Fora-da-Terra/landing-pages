"""Troca o código OAuth do RD Station Marketing e salva os tokens no .env."""

import json
import os
import re
import tempfile
from urllib.error import HTTPError
from urllib.request import Request, build_opener

from rd_tools import BASE, ROOT, NoRedirect


def main():
    path = ROOT / ".env"
    try:
        original = path.read_bytes()
        content = original.decode("utf-8")
    except (OSError, UnicodeError):
        print("Não foi possível ler o .env da raiz do projeto como UTF-8.")
        return 1

    values = {}
    for parameter, key in {
        "client_id": "FDT_RD_CLIENT_ID",
        "client_secret": "FDT_RD_CLIENT_SECRET",
        "code": "FDT_RD_ACCESS_TOKEN",
    }.items():
        matches = re.findall(env_pattern(key) + r"([^\r\n]*)", content)
        if len(matches) != 1 or not matches[0].strip().strip("\"'"):
            print(f"Preencha uma única entrada {key} no .env.")
            return 1
        values[parameter] = matches[0].strip().strip("\"'")

    request = Request(
        BASE + "/auth/token?token_by=code",
        data=json.dumps(values).encode("utf-8"),
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    try:
        with build_opener(NoRedirect()).open(request, timeout=30) as response:
            result = json.load(response)
    except HTTPError as error:
        print(f"O RD retornou HTTP {error.code}. O .env ficou intacto.")
        return 1
    except OSError:
        print("Falha de conexão com o RD. O .env ficou intacto.")
        return 1
    except ValueError:
        print("Resposta inválida do RD. O .env ficou intacto.")
        return 1

    tokens = [result.get(key) for key in ("access_token", "refresh_token")] if isinstance(result, dict) else []
    if not tokens or not all(isinstance(token, str) and re.fullmatch(r"[!-~]+", token) for token in tokens):
        print("O RD não retornou um par de tokens válido. O .env ficou intacto.")
        return 1

    newline = "\r\n" if "\r\n" in content else "\n"
    for key, value in zip(("RD_ACCESS_TOKEN", "FDT_RD_REFRESH_TOKEN", "FDT_RD_ACCESS_TOKEN"), (*tokens, "")):
        entry = f"{key}={value}"
        content, count = re.subn(env_pattern(key) + r"[^\r\n]*", lambda _: entry, content)
        if not count:
            content = content.rstrip("\r\n") + newline + entry + newline

    temporary_path = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".env.", delete=False) as temporary:
            temporary_path = temporary.name
            temporary.write(content.encode("utf-8"))
        if path.read_bytes() != original:
            print("O .env mudou durante a requisição. Os tokens não foram gravados.")
            return 1
        os.replace(temporary_path, path)
        temporary_path = None
    except OSError:
        print("O RD devolveu os tokens, mas houve uma falha ao atualizar o .env.")
        return 1
    finally:
        if temporary_path:
            os.unlink(temporary_path)

    print("Access token e refresh token gravados no .env.")
    return 0


def env_pattern(key):
    return rf"(?m)(?:^|(?<=\ufeff))[ \t]*{key}[ \t]*="


if __name__ == "__main__":
    raise SystemExit(main())
