# Acceptance Gates: Family Atlas Radial Generational Pedigree System

## G1: Production Build Verification
Builds cleanly with zero errors.
- CHECK: npm run build
- EXPECT: built in

## G2: Radial Layout & Coordinate Engine
Layout engine correctly positions nodes across 7 concentric generational rings (Gen I through Gen VII), handles marriage pairs with '&' badges, and calculates organic Bezier link paths.
- CHECK: node -e "import('./src/utils/radialLayout.js').then(m => { const { nodes, links, rings } = m.calculateRadialLayout(require('./src/data/initialFamilyData.js').INITIAL_MEMBERS, require('./src/data/initialFamilyData.js').INITIAL_RELATIONSHIPS, 'sarah-johnson-1891'); console.log('NODES:' + nodes.length + ',LINKS:' + links.length + ',RINGS:' + rings.length); })"
- EXPECT: NODES:

## G3: Top Navigation Bar Fidelity
Contains Family Atlas brand with globe icon, center search pill with search input, zoom minus, zoom plus, 4-arrow recenter, filter funnel, storybook chronicles, and user avatar.

## G4: Left Floating Navigation Toolbar
Contains 5 vertical icon buttons matching the reference image: Search, Zoom In (+), Zoom Out (-), 4-arrow Recenter / Fit, and Filter funnel.

## G5: Right Details Sidebar & Profile Drawer
Matches reference screenshot layout: close button, large circular photo with blue border, bold uppercase member name, birth-death years, biography, VITAL STATS section, TIMELINE section with blue "VIEW PROFILE" button, and RELATIONSHIPS section with Parent-Child / Marriage badges and action button.

## G6: Bottom Right Controls
Floating pill with tuning spark and info (i) icons for lineage legend and AI assistant.

## G7: Full Interactive Functionality
Complete pan & smooth zoom, node click to highlight lineage & open sidebar, double-click to re-center root, live search filtering with auto-focus, branch filtering (all/paternal/maternal/spouse/descendant), add relative, edit details, full profile view modal, chronicles view, and AI narrative generator.
