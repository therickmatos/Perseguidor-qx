-- Filtros do pandoc para o .tex do Overleaf (usados por pandoc.yaml).

-- 1) Figuras: no texto o caminho e ../imagens/ (para o GitHub mostrar);
--    no Overleaf as figuras ficam em imagens/, ao lado do .tex.
function Image(img)
  img.src = img.src:gsub('^%.%./imagens/', 'imagens/')
  return img
end

-- 2) Capitulos "Apêndice X — Titulo": poe \appendix antes do primeiro e tira
--    o prefixo do titulo (o LaTeX numera os apendices com letras sozinho).
local primeiro = true
function Header(h)
  if h.level ~= 1 or not FORMAT:match('latex') then return nil end
  local texto = pandoc.utils.stringify(h.content)
  local resto = texto:match('^Apêndice%s+%u%s+—%s+(.+)$')
  if not resto then return nil end
  h.content = pandoc.Inlines(resto)
  if primeiro then
    primeiro = false
    return { pandoc.RawBlock('latex', '\\appendix'), h }
  end
  return h
end
