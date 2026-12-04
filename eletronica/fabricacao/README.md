# Fabricação

Ainda sem o Gerber. Entra aqui o `.zip` exportado do EasyEDA Pro (o que vai para fabricar ou corroer), com a data no nome.
Exportar do `../easyeda/ProPrj_procopio3_2026-12-03_preenchido.epro` **depois de reconstruir o plano de GND** (Keep Island = No, Shift+B). O arquivo saiu do script sem o plano recalculado. As trilhas de GND da face de cima (U2.3–U2.9 e U3.3–U3.1) não são jumpers: não se solda fio nelas.

Furos que a mecânica exige na placa (DXF em [`../../mecanica/stl/anel_turbina_placa.dxf`](../../mecanica/stl/anel_turbina_placa.dxf), gerado por `mecanica/scripts/gerar_anel.py`):
- Ø38,0 para a turbina (EDF QX-Motor 30 mm);
- 3× Ø4,0 para as abas do anel, em r = 24,5 mm a 210°, 270° e 330° (0° = direita, 90° = frente);
- furos da frente para os braços da barra a 45,98 mm um do outro (M2,5).
