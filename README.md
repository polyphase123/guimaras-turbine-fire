# Guimaras wind turbine fire: a possible sequence in 3D

An interactive 3D illustration of the 24 December 2026 fire at Wind Turbine No. 5, San Lorenzo, Guimaras. It opens inside the nacelle and is laid out like a phone app, with tabs for the reported times, turbine size, cost estimate, usual warranty practice, map, grid notices, and the videos and photos of the fire.

**Open it:** https://polyphase123.github.io/guimaras-turbine-fire/

The official cause has not been announced. Each step is labelled as reported, seen in photos, or a possible scenario. The tail transformer as the starting point is an assumption. Flames, smoke and timing are illustrated, not calculated. The position of Turbine No. 5 is a best match from drone photos, not an official location.

Sources are listed on the page. Videos and photos are shown through their owners' own channels and none are copied here. This is an independent illustration, not affiliated with the Bureau of Fire Protection, the operator or the turbine maker.

## Changing it

The page source is in `src/`. Run `npm install` and `npm run build` there to rebuild `app.js` and `index.html`. The scripts in `src/geo/` made the land, map and field images.

## Credits

- Map data © OpenStreetMap contributors, Overture Maps Foundation (ODbL)
- Contains modified Copernicus Sentinel data 2026
- Elevation: Terrain Tiles on AWS
- 3D rendering: [three.js](https://threejs.org) (MIT)
- Font: Archivo (SIL Open Font License)
