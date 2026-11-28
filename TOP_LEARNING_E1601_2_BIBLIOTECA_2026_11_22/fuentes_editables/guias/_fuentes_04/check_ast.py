import ast, re, sys
R="/workspace/Clases-Prueba-TL/TOP_LEARNING_E1601_2_BIBLIOTECA_2026_11_22/fuentes_editables/kit_referencia/supabase_memoria/memoria.py"
orig=ast.parse(open(R).read())
ext=open("/tmp/claude-0/-workspace-Clases-Prueba-TL/fc61acbe-61be-5e5a-9f79-91c1a835bdb5/scratchpad/g04/memoria_extracto.py").read()
def strip_doc(n):
    n=ast.parse(ast.unparse(n)).body[0] if False else n
    for x in ast.walk(n):
        if isinstance(x,(ast.FunctionDef,ast.ClassDef)) and x.body and isinstance(x.body[0],ast.Expr) and isinstance(getattr(x.body[0],'value',None),ast.Constant) and isinstance(x.body[0].value.value,str):
            x.body=x.body[1:] or [ast.Pass()]
    return n
funcs={}
for n in ast.walk(orig):
    if isinstance(n,ast.FunctionDef): funcs[n.name]=n
ok=True
for m in re.finditer(r"# >>> (\w+)\n(.*?)# <<<",ext,re.S):
    tree=ast.parse(m.group(2))
    for n in ast.walk(tree):
        if isinstance(n,ast.FunctionDef):
            a=ast.dump(strip_doc(ast.parse(ast.unparse(funcs[n.name])).body[0]))
            b=ast.dump(strip_doc(ast.parse(ast.unparse(n)).body[0]))
            print(m.group(1), n.name, "IGUAL" if a==b else "DIFERENTE")
            ok &= a==b
print("TODO IGUAL" if ok else "HAY DIFERENCIAS")
