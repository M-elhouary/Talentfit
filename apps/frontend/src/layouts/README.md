# Talent navigation and branding

`BrandLink` renders the same light and dark image assets and the same header dimensions as the Home Page. It opens Home by default. `StitchNavbar` points it to the Talent dashboard. Messages and Interview Preparation are its only primary links. The account menu contains My Profile, Settings, and Sign Out.

`BrowserRouter` in `main.tsx` enables client-side links. `App.tsx` selects the public or Talent layout from the current location. Talent routes share one authenticated layout and navbar. Search Talent opens `/talent/directory`, which loads matching profiles from `GET /api/v1/talent/directory`.

`App.tsx` owns Light, Dark, and System settings. The same setter is passed to Settings, and the `talentfit-theme` key preserves the choice across routes and refreshes.
