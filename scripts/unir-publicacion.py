from pathlib import Path
from sys import argv

import pymupdf

output, *sources = map(Path, argv[1:])
with pymupdf.open() as combined:
    contents = []
    for index, path in enumerate(sources):
        label = "Resolución" if index == 0 else f"Anexo {index}"
        contents.append([1, label, combined.page_count + 1])
        with pymupdf.open(path) as original:
            if original.is_encrypted or not original.page_count:
                raise ValueError("PDF sin páginas accesibles")
            original.bake(annots=False, widgets=True)
            combined.insert_pdf(original, links=True, annots=False, widgets=False)
        combined.embfile_add(path.name, path.read_bytes(), filename=path.name, desc=label)
    combined.set_toc(contents)
    combined.set_metadata({"title": "Resolución y anexos", "author": "Altum Lumen S.A.C."})
    combined.save(output, garbage=4, deflate=True)
with pymupdf.open(output) as result:
    for path in sources:
        if result.embfile_get(path.name) != path.read_bytes():
            raise ValueError("El PDF conjunto no conserva un original")
