# Warzone: Final Strike
Browser FPS deathmatch against five bots, built with Three.js and Vite.

## Run locally (Node 18+)
    npm install
    npm run dev
    npm run build
    npm run preview

## Deploy
1. Unzip, then upload the contents (not the zip) to a new GitHub repository.
   `index.html` and `package.json` must be at the repository root.
2. On vercel.com: Add New > Project > import the repository.
3. Keep the detected Vite preset (build `npm run build`, output `dist`) and click Deploy.

## Test checklist
- Move, look, shoot, aim (2× scope on all weapons except shotgun), reload, switch weapons, jump, crouch
- Pause, resume, restart, finish a match
- On a phone in landscape: joystick, look, fire while moving

Progress (coins, operators, missions) is saved in the browser.
