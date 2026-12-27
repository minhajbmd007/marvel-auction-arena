# Character Portrait Setup

This folder contains the local portrait artwork used by Marvel Auction Arena.

## Style target
Use **Marvel-Rivals-style** character artwork:
- modern stylized superhero game art
- chest-up or waist-up portrait
- strong readable silhouette
- dramatic lighting
- clean subject separation
- dark, neutral or transparent background
- portrait orientation preferred

## Recommended image specifications
- Preferred size: **600 x 800** or **750 x 1000**
- Aspect ratio: **3:4**
- Format priority: **.webp**
- Also supported: **.png**, **.jpg**, **.jpeg**

## Important naming rule
Each file must match the character's `id` exactly.

The app automatically tries these paths in this order:

1. `/characters/<id>.webp`
2. `/characters/<id>.png`
3. `/characters/<id>.jpg`
4. `/characters/<id>.jpeg`

Example:
- `iron-man.webp`
- `spider-man.webp`
- `thor.webp`

If an image is missing, the game automatically falls back to the existing affinity emblem.

## Exact filenames for all 40 characters

### Common
- hawkeye.webp
- black-widow.webp
- falcon.webp
- daredevil.webp
- punisher.webp
- rocket.webp
- mantis.webp
- mystique.webp
- shocker.webp
- elektra.webp

### Rare
- spider-man.webp
- captain-america.webp
- black-panther.webp
- winter-soldier.webp
- ant-man.webp
- wolverine.webp
- cyclops.webp
- beast.webp
- star-lord.webp
- gamora.webp
- luke-cage.webp
- iron-fist.webp

### Epic
- iron-man.webp
- hulk.webp
- doctor-strange.webp
- vision.webp
- storm.webp
- rogue.webp
- groot.webp
- drax.webp
- loki.webp
- ultron.webp
- venom.webp
- ghost-rider.webp

### Omega
- thor.webp
- scarlet-witch.webp
- jean-grey.webp
- magneto.webp
- thanos.webp
- silver-surfer.webp

## Full ID list for copy/paste

hawkeye
black-widow
falcon
daredevil
punisher
rocket
mantis
mystique
shocker
elektra
spider-man
captain-america
black-panther
winter-soldier
ant-man
wolverine
cyclops
beast
star-lord
gamora
luke-cage
iron-fist
iron-man
hulk
doctor-strange
vision
storm
rogue
groot
drax
loki
ultron
venom
ghost-rider
thor
scarlet-witch
jean-grey
magneto
thanos
silver-surfer

## Setup checklist
1. Add one portrait image per character into this folder.
2. Make sure filenames match the IDs exactly.
3. Prefer `.webp` files for best compression.
4. Run `npm run dev` or `npm run build` after adding the images.
5. Open the game and verify portraits appear in auctions, squads and battles.

## Notes
- Keep filenames lowercase.
- Do not add spaces.
- Do not rename IDs unless you also change the backend character data.
- If you use `.png`, `.jpg` or `.jpeg`, the game will still work.