ResQ AI - Synthetic Seed Data (demo only)
==========================================
All records are synthetic. Facility names are labelled "Demo ..." and no contact
details are included. Coordinates are jittered around each city centre so every
facility has a unique, plausible position on the Leaflet map.

NOTE: These files were generated from the field list in the project brief. The
Spring Boot entities / Neon schema were NOT available when generating, so field
names may need a quick mapping (e.g. Jackson @JsonProperty, or a rename in the
importer) to match your entity columns.

FILES AND RECORD COUNTS
-----------------------
cities.json           152  Unique cities (Udaipur exists twice: Rajasthan and Tripura -
                           different cities, so they keep separate IDs). Delhi/New Delhi is one
                           record; alternate names live in alternateNames.
resources.json          6  Shared catalogue: Drinking Water, Food Packets, Medical Kits,
                           Blankets, Tents, First-Aid Kits.
hospitals.json        320  2 per city (3 in 16 large cities). totalBeds, availableBeds, status.
shelters.json         320  2-3 per city. capacity, currentOccupancy, availableCapacity,
                           facilities. 65 shelters are NEARLY_FULL or FULL.
rescue_teams.json     320  2-3 per city. teamType, teamSize, availableMembers, equipment.
fire_stations.json    320  2-3 per city. fireEngines, availableFireEngines, personnelCount.
warehouses.json       168  1 per city (2 in the 16 large cities).
warehouse_stock.json 1008  6 rows per warehouse (one per resource).
                           availableQuantity = totalQuantity - reservedQuantity - assignedQuantity.
                           A handful of warehouses are deliberately low on stock.

IMPORT ORDER (foreign keys matter)
----------------------------------
1. cities.json
2. resources.json
3. hospitals.json, shelters.json, rescue_teams.json, fire_stations.json, warehouses.json
   (all reference cityId)
4. warehouse_stock.json (references warehouseId and resourceId)

HOW TO IMPORT VIA THE SPRING BOOT BACKEND
-----------------------------------------
Option A - POST each file to an existing/created bulk endpoint in the order above.
Option B - a one-off CommandLineRunner (run once, then remove) using Jackson:
   ObjectMapper om = new ObjectMapper();
   List<City> cities = om.readValue(new File("seed-data/cities.json"),
       new TypeReference<List<City>>() {});
   cityRepository.saveAll(cities);
   ... repeat in the order above.
If your entities use generated IDs, import with the file IDs preserved or remap
cityId / warehouseId / resourceId while loading, so references stay valid.

STATUS VALUES USED
------------------
hospital: OPERATIONAL | LIMITED | AT_CAPACITY
shelter: OPEN | NEARLY_FULL | FULL
rescue team: AVAILABLE | PARTIALLY_AVAILABLE | DEPLOYED
fire station: OPERATIONAL | LIMITED
warehouse: ACTIVE

VALIDATION
----------
Run:  python3 validate_seed_data.py
It checks JSON syntax, record counts, unique IDs, cityId/warehouseId/resourceId
references, minimum counts per city, non-negative quantities, bed/occupancy/
member/engine limits, stock arithmetic, unique coordinates and distance from city
centre.
