# Fabricação

Ainda sem o Gerber. Entra aqui o `.zip` exportado do EasyEDA Pro (o que vai para fabricar ou corroer), com a data no nome.
Exportar da versão escolhida em [`../easyeda/`](../easyeda/README.md) (a procopio3 de 03/12 ou a de 09/12, com a chave MOSFET, depois de atualizar o esquemático dela) **depois de reconstruir o plano de GND** (Shift+B, com Keep Island = Yes). O passo a passo está no README de `easyeda/`.

Furos que a mecânica exige na placa (DXF em [`../../mecanica/stl/anel_turbina_placa.dxf`](../../mecanica/stl/anel_turbina_placa.dxf), gerado por `mecanica/scripts/gerar_anel.py`):
- Ø38,0 para a turbina (EDF QX-Motor 30 mm);
- 3× Ø4,0 para as abas do anel, em r = 24,5 mm a 210°, 270° e 330° (0° = direita, 90° = frente);
- furos da frente para os braços da barra a 45,98 mm um do outro (M2,5).
