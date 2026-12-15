# Talent navigation and branding

`BrandLink` renders the same light and dark image assets and the same header dimensions as the Home Page. It opens Home by default. `Navbar` points it to the Talent dashboard. Messages and Interview Preparation are its only primary links. The account menu contains My Profile, Settings, and Sign Out.

`BrowserRouter` in `main.tsx` enables client-side links. `App.tsx` selects the public or Talent layout from the current location. Talent routes share one authenticated layout and navbar. Search Talent opens `/talent/directory`, which loads matching profiles from `GET /api/v1/talent/directory`.

`App.tsx` runs `useTheme` and passes its setter to Settings. The hook handles Light, Dark, and System settings and saves the choice under `talentfit-theme` across routes and refreshes.
