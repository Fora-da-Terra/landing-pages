"""Empacota o endpoint e suas bibliotecas PHP; sem WordPress ou credenciais."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
source = root / "integrations/php"
output = root / ".runtime/fdt-rd-endpoint.zip"
output.parent.mkdir(exist_ok=True)
with ZipFile(output, "w", ZIP_DEFLATED) as archive:
    for name in ["public/submit.php", "private/lib/planner.php", "private/lib/runtime.php", "private/lib/questionnaire.json"]:
        archive.write(source / name, name)
    archive.write(source / "private/config.example.php", "private/config.example.php")
print(output)
