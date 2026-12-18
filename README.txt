Call Sheet

Launch and use
Open index.html for a quick local preview. Use a stable production domain for day-to-day work. The app has no sign-in page or database.

A fresh tab starts blank. New sheet creates a separate shoot day. Use the pencil to edit the current day, scene or cast member. Saving changes updates the current sheet, and refreshing the same tab brings it back. History lists saved sheets with the most recently edited ones first. It keeps each sheet's latest state, not every individual edit.

Publish to Vercel
1. Extract the ZIP into a folder. Keep index.html, both JavaScript files, the CSS, images, logo and fonts together.
2. Open PowerShell in the extracted folder containing index.html. Install Node.js if npx is missing.
3. Run npx vercel link and sign in as the site owner if prompted. Select your existing Call Sheet project or create a project.
4. Run npx vercel --prod and follow the prompts. For a plain static project, use the Other framework preset. Leave the build command empty and serve the project root.
5. In project Settings, check Deployment Protection. Standard Protection keeps preview deployments protected and leaves the production domain accessible. Share that domain and verify it in a private window without signing in.

For a Git-connected project, put the extracted site files in the project's configured root, commit them and push to the production branch.

Keeping your history
Saved sheets are stored locally for this browser profile and website address. Anyone using the same browser profile on this site can open them. The data is not sent to a server or shared between visitors. Avoid private browsing for records you want to keep.

History > Download backup saves your sheets in a JSON file. Keep it private. On another browser or domain, choose History > Import backup, select that file and open the sheet you want. Download a backup before clearing browser data. A sheet saved by the older version at the same address is also available through History.
