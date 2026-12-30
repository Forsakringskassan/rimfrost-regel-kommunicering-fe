# rimfrost-regel-kommunicering-fe changelog

Changelog of rimfrost-regel-kommunicering-fe.

## 0.1.0 (2026-12-30)

### Features

-  ta bort anteckningarna om PATCH uppgiftskommentar och höj BFF-kontraktet till 0.3.0 (FKPOC-1555) ([a5a7e](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/a5a7e7fa5145909) julolsso)  
-  använd genererade typer från BFF:ens kontrakt i stället för handskrivna typer (FKPOC-1587) ([05bfc](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/05bfc3a60d5195a) julolsso)  
-  pin FKUI to 6.65.0 and vue to ^3.5.40 (FKPOC-1649) ([9a5f9](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/9a5f947e16959b3) LisaWedin_Ductus)  

### Bug Fixes

-  **deps**  update @fkui packages to v6.66.1 (#20) ([ebd33](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/ebd3370fd9b21d2) renovate[bot])  
-  address review comments (FKPOC-1649) ([e1ea9](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/e1ea912cc1055f3) LisaWedin_Ductus)  

### Dependency updates

- lock file maintenance (#15) ([2baa4](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/2baa473949007f4) renovate[bot])  
- update forsakringskassan/.github digest to 28e041c (#14) ([22f1c](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/22f1cb67b319d4e) renovate[bot])  
### Other changes


## 0.0.4 (2026-12-11)

### Bug Fixes

-  Adapt api types to bff openapi ([aaed0](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/aaed05dd679d946) Lars Persson)  

### Dependency updates

- update dependency vue-tsc to ^3.4.1 (#11) ([a4237](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/a42376ab8c731a9) renovate[bot])  
- update dependency @vitejs/plugin-vue to ^6.1.1 (#10) ([b84f7](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/b84f79a75da34df) renovate[bot])  
## 0.0.3 (2026-12-08)

### Bug Fixes

-  address review comments (FKPOC-1579) ([7ee94](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/7ee947150259a3c) LisaWedin_Ductus)  
-  try the task again on 403 right after tilldelning (FKPOC-1579) ([42931](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/429314c87ae2948) LisaWedin_Ductus)  
-  address review comments (FKPOC-1578) ([c0e8a](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/c0e8aec653fa80c) LisaWedin_Ductus)  
-  show the kund's kön sent by the BFF (FKPOC-1578) ([2246e](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/2246e9ea211cc8e) LisaWedin_Ductus)  

### Dependency updates

- update dependency @vue/test-utils to ^2.6.0 (#7) ([b3cc0](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/b3cc0a1261c29a2) renovate[bot])  
- update forsakringskassan/.github digest to 1c8b290 (#6) ([da2e5](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/da2e5f7db58bac1) renovate[bot])  
- update dependency @vitejs/plugin-vue to ^6.0.10 (#3) ([1723b](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/1723b1b6ec46326) renovate[bot])  
### Other changes

**Merge branch 'fix/FKPOC-1578-visa-kundens-kon' into fix/FKPOC-1579-forsok-igen-vid-403**

* # Conflicts: 
* #	docs/krav.md 

[5c021](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/5c021c64fa0a180) LisaWedin_Ductus *2026-12-07 13:30:51*


## rimfrost-1_3 (2026-11-24)

## 0.0.2 (2026-11-24)

### Bug Fixes

-  address review comments (FKPOC-1501) ([2e27c](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/2e27c861dc56152) LisaWedin_Ductus)  
-  pin @module-federation/vite to the portal's 1.15.2 (FKPOC-1501) ([9f509](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/9f5099d4611ce5e) LisaWedin_Ductus)  
-  take the handläggare's token as the authorization prop from the portal (FKPOC-1501) ([411aa](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/411aa8e9053f77a) LisaWedin_Ductus)  

### Other changes


## 0.0.1 (2026-11-19)

### Bug Fixes

-  comments and validation ([cb569](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/cb56903961d5414) Nils Elveros)  
-  always set beslutsutfall ([01010](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/01010fc731f9814) Nils Elveros)  
-  update to the changes in kommunicering-bff ([e15f9](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/e15f961df128d35) Nils Elveros)  
-  add fe for kommunicering ([98d37](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/98d3741dbe3aa49) Nils Elveros)  

### Other changes

**Initial commit**


[73a38](https://github.com/Forsakringskassan/rimfrost-regel-kommunicering-fe/commit/73a381fdfbd161e) NilsElveros *2026-11-16 09:10:32*


