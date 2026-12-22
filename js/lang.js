/* Item Maker - languages. The code is written with the English texts; T() turns them into the chosen language.
   Leading emojis are kept, so 'Color' also translates '🎨 Color'. Texts with names or numbers inside are in PATTERNS. */
(function () {
  'use strict';
  const DE = {
    // top bar, tools, view
    'Undo': 'Zurück', 'Redo': 'Vor', 'Surprise me': 'Überrasch mich', 'New': 'Neu', 'My items': 'Meine Items', 'Help': 'Hilfe', 'Send to Roblox': 'An Roblox senden', 'Item Maker': 'Item Maker',
    'Undo (Ctrl+Z)': 'Rückgängig (Strg+Z)', 'Redo (Ctrl+Y)': 'Wiederholen (Strg+Y)', 'Get a random item': 'Hol dir ein zufälliges Item', 'Start a new empty item': 'Ein neues leeres Item anfangen',
    'Save and open your items': 'Deine Items speichern und öffnen', 'How does it work?': 'Wie geht das?', 'Settings': 'Einstellungen', 'My Item': 'Mein Item',
    'Shapes': 'Formen', 'Ready': 'Fertig', 'My parts': 'Meine Teile', 'Move': 'Bewegen', 'Turn': 'Drehen', 'Size': 'Größe', 'Model': 'Modell', 'Snap': 'Raster', 'All': 'Alles', 'Join': 'Kleben', 'Look': 'Pinsel',
    'Move (1)': 'Bewegen (1)', 'Turn (2)': 'Drehen (2)', 'Size (3)': 'Größe (3)', 'Model: pull each side of a part in or out (4)': 'Modell: jede Seite eines Teils rein- oder rausziehen (4)',
    'Move in neat steps': 'In gleichmäßigen Schritten bewegen', 'Move the whole item at once': 'Das ganze Item auf einmal bewegen', 'Pick several parts, then stick them together': 'Mehrere Teile auswählen und zusammenkleben',
    'Copy the color, material and effects of one part onto other parts': 'Farbe, Material und Effekte eines Teils auf andere Teile malen',
    'Pick the avatar dummy': 'Wähle die Figur', 'Effects': 'Effekte', 'Play or pause the effects': 'Effekte abspielen oder anhalten', 'Change the background': 'Hintergrund wechseln',
    'Night': 'Nacht', 'Day': 'Tag', 'Sunset': 'Abendrot', 'Space': 'Weltall', '🍬 Candy': '🍬 Bonbon', 'Change the clothes of the dummy': 'Die Figur umziehen', 'Sounds on or off': 'Töne an oder aus',
    'Look at your item from this side': 'Schau dein Item von dieser Seite an', 'Front': 'Vorne', 'Side': 'Seite', '🔙 Back': '🔙 Hinten', 'Top': 'Oben', 'Bottom': 'Unten', 'Left': 'Links', 'Right': 'Rechts',
    'From the front': 'Von vorne', 'From the side': 'Von der Seite', 'From the back': 'Von hinten', 'From the top': 'Von oben',
    'Your missions and stars': 'Deine Missionen und Sterne', 'Find': 'Finden', 'Zoom in on the part you picked': 'Zum gewählten Teil zoomen', 'Turntable': 'Karussell',
    'Slowly turn the camera around your item': 'Die Kamera langsam um dein Item drehen', 'Photo': 'Foto', 'Save a picture of your item': 'Ein Bild von deinem Item speichern', 'Where does it go?': 'Wo kommt es hin?',
    'Add': 'Dazu', 'Change': 'Ändern', 'View': 'Ansehen', 'Add shapes and ready-made items': 'Formen und fertige Items hinzufügen', 'Change colors, size and effects': 'Farben, Größe und Effekte ändern', 'Show only your item': 'Nur dein Item zeigen',
    'Head': 'Kopf', 'Face': 'Gesicht', 'Neck': 'Hals', 'Shoulder': 'Schulter', '🎒 Back': '🎒 Rücken', 'Chest': 'Brust', 'Waist': 'Hüfte', 'Tail': 'Schwanz', 'In hand': 'In der Hand', 'Just a prop': 'Nur Deko',
    'This will be a tool you hold in your hand.': 'Das wird ein Werkzeug, das du in der Hand hältst.', 'This will be a prop you can place in your game.': 'Das wird Deko, die du in dein Spiel stellen kannst.',
    'The yellow dot is where the item sticks to your avatar.': 'Am gelben Punkt hält das Item an deinem Avatar fest.',
    // shapes
    'Building blocks': 'Bausteine', 'Signs and symbols': 'Zeichen und Symbole', 'Nature and animals': 'Natur und Tiere', 'Tools and weapons': 'Werkzeuge und Waffen', 'Fun stuff': 'Lustiges',
    'Block': 'Block', 'Ball': 'Kugel', 'Cylinder': 'Zylinder', 'Coin': 'Münze', 'Ramp': 'Rampe', 'Corner': 'Ecke', 'Pyramid': 'Pyramide', 'Cone': 'Kegel', 'Gem': 'Edelstein', 'Ring': 'Ring', 'Arch': 'Bogen', 'Star': 'Stern', 'Heart': 'Herz',
    'Triangle': 'Dreieck', 'Plus': 'Plus', 'Arrow': 'Pfeil', 'Lightning': 'Blitz', 'Moon': 'Mond', 'Cloud': 'Wolke', 'Flower': 'Blume', 'Wing': 'Flügel', 'Horn': 'Horn', 'Spiral': 'Spirale', 'Pill': 'Kapsel', 'Bone': 'Knochen', 'Gear': 'Zahnrad',
    'Dome': 'Kuppel', 'Tube': 'Rohr', 'Hexagon': 'Sechseck', 'Cage': 'Käfig', 'Stairs': 'Treppe', 'Drop': 'Tropfen', 'Flame': 'Flamme', 'Wave': 'Welle', 'Bow': 'Schleife', 'Crown': 'Krone', 'Sun': 'Sonne', 'Snowflake': 'Flocke',
    'Music note': 'Musiknote', 'Leaf': 'Blatt', 'Tree': 'Baum', 'Mushroom': 'Pilz', 'Fish': 'Fisch', 'Butterfly': 'Falter', 'Paw': 'Pfote', 'Shield': 'Schild', 'Blade': 'Klinge', 'Key': 'Schlüssel', 'Rocket': 'Rakete', 'Spiky ball': 'Stachel-kugel',
    'Egg': 'Ei', 'Barrel': 'Fass', 'Donut': 'Donut', 'Spikes': 'Stacheln', 'Check mark': 'Haken', 'Speech bubble': 'Sprech-blase', 'Anchor': 'Anker', 'Crystal': 'Kristall', 'Ghost': 'Geist', 'Cat head': 'Katzen-kopf', 'Spider': 'Spinne', 'Bat wing': 'Fledermaus',
    'Antler': 'Geweih', 'Planet': 'Planet', 'Hammer': 'Hammer', 'Axe': 'Axt', 'Trident': 'Dreizack', 'Trophy': 'Pokal', 'Potion bottle': 'Zauber-flasche', 'Bell': 'Glocke', 'Umbrella': 'Schirm', 'Plane': 'Flugzeug', 'UFO': 'UFO', 'Mustache': 'Schnurr-bart',
    'Hourglass': 'Sanduhr', 'Snowman': 'Schnee-mann', 'Lollipop': 'Lolli', 'Candy': 'Bonbon', 'Cupcake': 'Cupcake', 'Carrot': 'Karotte', 'Ladder': 'Leiter', 'Table': 'Tisch', 'Letters': 'Buch-staben',
    'Gift': 'Geschenk', 'Candy cane': 'Zuckerstange', 'Bauble': 'Christbaum\u00adkugel', 'Smile': 'Lächeln', 'Pumpkin': 'Kürbis', 'House': 'Haus', 'Car': 'Auto', 'Winter and parties': 'Winter und Feste',
    'Winter hat': 'Wintermütze', 'Fluffy band': 'Flauschband', 'Pompom': 'Bommel', 'Reindeer': 'Rentier', 'Surprise gift': 'Überraschungspaket', 'Box': 'Kiste', 'Lid': 'Deckel', 'Stripe': 'Streifen', 'Snow globe': 'Schneekugel', 'Smiley mask': 'Smiley-Maske',
    // mirror, try it, color blend, card, film
    'Mirror': 'Spiegel', 'Mirror mode: build one side, the other side copies it': 'Spiegel-Modus: Bau eine Seite, die andere macht es nach', 'Mirror on! Move a part to one side and its twin appears on the other side.': 'Spiegel an! Schieb ein Teil zur Seite, dann erscheint gegenüber sein Zwilling.',
    'Try it': 'Probelauf', 'Run': 'Rennen', '🐸 Jump': '🐸 Springen', 'Dance': 'Tanzen', 'Let the dummy run, jump and dance with your item': 'Lass die Figur mit deinem Item rennen, springen und tanzen', 'Click again for the next move.': 'Klick nochmal für die nächste Bewegung.',
    'Color blend': 'Farbverlauf', 'Two colors': 'Zwei Farben', 'First color': 'Erste Farbe', 'From top to bottom': 'Von oben nach unten', 'From side to side': 'Von einer Seite zur anderen',
    'Picture, trading card or film of your item': 'Bild, Sammelkarte oder Film von deinem Item', 'Show your item': 'Zeig dein Item', 'Picture': 'Bild', 'Trading card': 'Sammelkarte', 'Building film': 'Bau-Film', 'Your building film': 'Dein Bau-Film', 'Stop': 'Stopp', 'Save card': 'Karte speichern',
    'Common': 'Normal', 'Rare': 'Selten', 'Epic': 'Episch', 'Legendary': 'Legendär', 'More parts, colors and effects make your card rarer. Turn the 3D view first to get another picture.': 'Mit mehr Teilen, Farben und Effekten wird deine Karte seltener. Dreh vorher die 3D-Ansicht, um ein anderes Bild zu bekommen.',
    'Build a few steps first, then watch your film.': 'Bau erst ein paar Schritte, dann gibt es deinen Film.', 'Build with the mirror': 'Bau mit dem Spiegel', 'Let the dummy run': 'Lass die Figur rennen', 'Make a trading card': 'Mach eine Sammelkarte', 'mirror ·': 'Spiegel ·',
    // sides, texture editor
    'Sides': 'Seiten', 'Back': 'Hinten', 'The sides can be painted as soon as the real 3D shape is loaded.': 'Die Seiten kannst du anmalen, sobald die echte 3D-Form geladen ist.', 'Paint one side of a part: click the side': 'Eine Seite anmalen: Klick die Seite an', 'Click the side you want to paint.': 'Klick die Seite an, die du anmalen willst.', 'Paint the sides': 'Seiten anmalen', 'Paint this side': 'Diese Seite anmalen',
    'Pencil': 'Stift', 'Fill': 'Füllen', 'Eraser': 'Radierer', 'Pick a color': 'Farbe holen', 'Paint both halves at once': 'Beide Hälften gleichzeitig malen', '↶ Undo': '↶ Zurück', 'Patterns': 'Muster', 'Pixels': 'Pixel',
    'Stripes': 'Streifen', 'Checkers': 'Karo', 'Diagonal': 'Schräg', 'Dots': 'Punkte', 'Bricks': 'Ziegel', 'Planks': 'Bretter', 'Camo': 'Tarnmuster', 'Tiger': 'Tiger', 'Frame': 'Rahmen',
    'Picture from a file': 'Bild aus Datei', 'On all sides': 'Auf alle Seiten', 'Clear': 'Leeren', 'Done': 'Fertig', 'This picture could not be opened.': 'Dieses Bild ließ sich nicht öffnen.', 'Remove all pictures': 'Alle Bilder entfernen',
    'This shape is not flat. The paint follows it in small steps, and only where the shape is.': 'Diese Form ist nicht flach. Die Farbe folgt ihr in kleinen Stufen, und nur dort, wo die Form ist.',
    'Click a side to paint it: colors, patterns, pixels or your own picture.': 'Klick eine Seite an und male sie an: Farben, Muster, Pixel oder dein eigenes Bild.', 'Paint a side': 'Male eine Seite an', 'Use a Roblox item': 'Benutze ein Roblox-Item',
    // Roblox catalogue
    'Roblox catalogue': 'Roblox-Katalog', 'Roblox item': 'Roblox-Item', 'Items made by Roblox. Click one, then change its color, size, sides and effects.': 'Items von Roblox. Klick eins an und ändere dann Farbe, Größe, Seiten und Effekte.',
    'Search': 'Suchen', 'Search, for example: crown': 'Suchen, zum Beispiel: crown', 'Hats': 'Hüte', 'Hair': 'Haare', '🌟 All': '🌟 Alle', 'Nothing found. Try another word (the names are in English).': 'Nichts gefunden. Probier ein anderes Wort (die Namen sind englisch).',
    'The items belong to Roblox. Use them in your own Roblox games, but do not sell them as your own. Pictures and shapes are loaded from Roblox.': 'Die Items gehören Roblox. Benutze sie in deinen eigenen Roblox-Spielen, aber verkaufe sie nicht als deine eigenen. Bilder und Formen werden von Roblox geladen.',
    'Here in the browser you see these items as a flat picture. In Roblox Studio they are real 3D. To see 3D here too, open Item Maker with “Start Item Maker” (Windows) or use the Android app.': 'Hier im Browser siehst du diese Items als flaches Bild. In Roblox Studio sind sie echtes 3D. Für 3D auch hier: Öffne den Item Maker mit „Start Item Maker“ (Windows) oder nimm die Android-App.',
    'It is on! Change its color, size and effects.': 'Es sitzt! Ändere Farbe, Größe und Effekte.', 'Original look': 'Original', 'One color': 'Eine Farbe', 'White keeps the original colors. Every other color is mixed in.': 'Weiß lässt die Originalfarben. Jede andere Farbe wird dazugemischt.',
    // materials
    'Plastic': 'Plastik', 'Smooth': 'Glatt', 'Neon glow': 'Neonlicht', 'Metal': 'Metall', 'Shiny foil': 'Glanzfolie', 'Glass': 'Glas', 'Ice': 'Eis', 'Wood': 'Holz', 'Fabric': 'Stoff', 'Marble': 'Marmor', 'Sand': 'Sand', 'Steel plate': 'Stahlplatte', 'Force field': 'Kraftfeld',
    // particles
    'Sparkles': 'Glitzer', 'Fire': 'Feuer', 'Smoke': 'Rauch', 'Magic dust': 'Zauberstaub', 'Rainbow': 'Regenbogen', 'Snow': 'Schnee', 'Bubbles': 'Seifenblasen', 'Embers': 'Funken', 'Fireflies': 'Glühwürmchen', 'Fountain': 'Springbrunnen', 'Confetti': 'Konfetti',
    'Aura': 'Aura', 'Blue fire': 'Blaues Feuer', 'Shadow fire': 'Schattenfeuer', 'Slime bubbles': 'Schleimblasen', 'Mist': 'Nebel', 'Lava drips': 'Lavatropfen', 'Rain': 'Regen', 'Galaxy': 'Galaxie', 'Petals': 'Blütenblätter', 'Gold dust': 'Goldstaub', 'Electric': 'Elektrisch',
    // ready-made items and their parts
    'Band': 'Band', 'Spike': 'Zacke', 'Jewel': 'Juwel', 'Angel halo': 'Heiligen\u00adschein', 'Halo': 'Schein', 'Wizard hat': 'Zauberhut', 'Brim': 'Krempe', 'Hat': 'Hut', 'Top hat': 'Zylinderhut', 'Ribbon': 'Hutband', 'Propeller cap': 'Propellermütze', 'Cap': 'Kappe', 'Stick': 'Stab',
    'Propeller': 'Propeller', 'Knob': 'Knopf', 'Cat ears': 'Katzenohren', 'Right ear': 'Rechtes Ohr', 'Right inside': 'Rechts innen', 'Left ear': 'Linkes Ohr', 'Left inside': 'Links innen', 'Dragon horns': 'Drachenhörner', 'Right horn': 'Rechtes Horn', 'Left horn': 'Linkes Horn',
    'Headphones': 'Kopfhörer', 'Right cup': 'Rechte Muschel', 'Left cup': 'Linke Muschel', 'Right light': 'Rechtes Licht', 'Left light': 'Linkes Licht', 'Cool glasses': 'Coole Brille', 'Right lens': 'Rechtes Glas', 'Left lens': 'Linkes Glas', 'Bridge': 'Steg',
    'Right arm': 'Rechter Bügel', 'Left arm': 'Linker Bügel', 'Shoulder gem': 'Schulterkristall', 'Angel wings': 'Engelsflügel', 'Right wing': 'Rechter Flügel', 'Left wing': 'Linker Flügel', 'Jetpack': 'Jetpack', 'Right tank': 'Rechter Tank', 'Left tank': 'Linker Tank',
    'Middle': 'Mitte', 'Right jet': 'Rechte Düse', 'Left jet': 'Linke Düse', 'Fox tail': 'Fuchsschwanz', 'Star orbit': 'Sternenkreis', 'Big bow': 'Große Schleife', 'Mushroom hat': 'Pilzhut', 'Under': 'Unterseite', 'Spot': 'Punkt', 'Butterfly wings': 'Falterflügel',
    'Right top wing': 'Rechter Flügel oben', 'Right low wing': 'Rechter Flügel unten', 'Left top wing': 'Linker Flügel oben', 'Left low wing': 'Linker Flügel unten', 'Spiky mace': 'Stachelkeule', 'End': 'Ende', 'Fire blade': 'Feuerklinge', 'Grip': 'Griff', 'Guard': 'Handschutz',
    'Hero shield': 'Heldenschild', 'Strap': 'Riemen', 'Rocket buddy': 'Raketen-Kumpel', 'Sword': 'Schwert', 'Pommel': 'Knauf', 'Tip': 'Spitze', 'Magic wand': 'Zauberstab', 'Balloon': 'Luftballon', 'String': 'Schnur', 'Knot': 'Knoten', 'Ghost buddy': 'Geister-Kumpel',
    'Right eye': 'Rechtes Auge', 'Left eye': 'Linkes Auge', 'Tiny planet': 'Mini-Planet', 'UFO hat': 'UFO-Hut', 'Saucer': 'Untertasse', 'Beam': 'Strahl', 'Spider friend': 'Spinnen-Freund', 'Bat wings': 'Fledermausflügel', 'Viking helmet': 'Wikingerhelm', 'Helmet': 'Helm',
    'Rim': 'Rand', 'Antlers': 'Geweih', 'Right antler': 'Rechtes Geweih', 'Left antler': 'Linkes Geweih', 'Bell collar': 'Glöckchenband', 'Collar': 'Halsband', 'Hi bubble': 'Hi-Blase', 'Bubble': 'Blase', 'Crystal back': 'Kristallrücken', 'Big crystal': 'Großer Kristall',
    'Right crystal': 'Rechter Kristall', 'Left crystal': 'Linker Kristall', 'Dino spikes': 'Dino-Stacheln', 'Sky plane': 'Himmelsflieger', 'Thunder hammer': 'Donnerhammer', 'Handle': 'Stiel', 'Right band': 'Rechtes Band', 'Left band': 'Linkes Band', 'Battle axe': 'Streitaxt',
    'Right blade': 'Rechte Klinge', 'Left blade': 'Linke Klinge', 'Sea trident': 'Meeres-Dreizack', 'Magic potion': 'Zaubertrank', 'Bottle': 'Flasche', 'Potion': 'Trank', 'Cork': 'Korken', 'Winner trophy': 'Siegerpokal', 'Base': 'Sockel', 'Cup': 'Becher',
    'Snowman buddy': 'Schneemann-Kumpel', 'Nose': 'Nase', 'Ice cream': 'Eiscreme', 'Strawberry': 'Erdbeere', 'Vanilla': 'Vanille', 'Cherry': 'Kirsche', 'Group': 'Gruppe', 'Row': 'Reihe', 'Tower': 'Turm', 'Sprinkle': 'Streusel', 'Piece': 'Stück', 'My piece': 'Mein Stück',
    // left panel
    'Click a shape to add it to your item.': 'Klick eine Form an, um sie hinzuzufügen.', 'My pieces': 'Meine Stücke', 'Your own saved creations. Click one to add it to this build.': 'Deine gespeicherten Werke. Klick eins an, um es hier einzubauen.',
    'Save your own creations here, then add them to any new build with one click.': 'Speichere hier deine eigenen Werke und baue sie später mit einem Klick wieder ein.', 'Rename, save as file or delete': 'Umbenennen, als Datei speichern oder löschen',
    'Save what you built as a piece': 'Dein Werk als Stück speichern', 'Save a piece': 'Stück speichern', 'Add a piece or item that was saved as a file': 'Ein Stück oder Item aus einer Datei hinzufügen', 'Add from a file': 'Aus Datei holen',
    'Ready-made items': 'Fertige Items', 'Start from a finished item, then change the colors and effects.': 'Starte mit einem fertigen Item und ändere Farben und Effekte.',
    'Your item has no parts yet. Open Shapes or Ready-made to add some.': 'Dein Item hat noch keine Teile. Hol dir welche unter Formen oder Fertig.', 'All the parts of your item. Click one to change it. Hold Shift to pick several.': 'Alle Teile deines Items. Klick eins an, um es zu ändern. Mit Umschalt wählst du mehrere.',
    'Copy': 'Kopieren', 'Delete': 'Löschen', 'Unstick these parts': 'Diese Teile wieder lösen',
    // right panel
    'Part': 'Teil', 'Part name': 'Name des Teils', 'Letters to show': 'Buchstaben', 'Type up to 10 letters or numbers.': 'Tippe bis zu 10 Buchstaben oder Zahlen.', 'Pick group': 'Gruppe wählen', 'Leave': 'Verlassen', 'This part left the group.': 'Das Teil hat die Gruppe verlassen.',
    'Color': 'Farbe', 'Any color you want': 'Jede Farbe, die du willst', 'Surprise': 'Überraschung', 'Made of': 'Material', 'See-through': 'Klar', 'Bigger': 'Größer', 'Wide': 'Breit', 'Tall': 'Hoch', 'Deep': 'Tief', 'Position': 'Position', 'Turn °': 'Drehen °',
    'Numbers are in studs, just like in Roblox Studio.': 'Die Zahlen sind in Studs, wie in Roblox Studio.', 'Model: pull one side': 'Modell: eine Seite ziehen', 'Or drag the colored arrows on the part.': 'Oder zieh an den bunten Pfeilen am Teil.',
    'Show an arrow on every side of the part (4)': 'An jeder Seite einen Pfeil zeigen (4)', 'Drag the sides with arrows': 'Seiten mit Pfeilen ziehen',
    'Try a lucky mix of effects': 'Eine zufällige Effekt-Mischung ausprobieren', 'Surprise effects': 'Zufalls-Effekte', 'Switch all effects off': 'Alle Effekte ausschalten', 'None': 'Keine', 'Sparkle and shine': 'Glitzern und leuchten',
    'Particles': 'Partikel', 'Particle color': 'Partikelfarbe', 'How many': 'Anzahl', 'Speed': 'Tempo', 'Last long': 'Dauer', 'Float / fall': 'Steigen', 'Spread °': 'Breite °', 'Light': 'Licht', 'Light color': 'Lichtfarbe', 'Bright': 'Hell', 'Reach': 'Weite',
    'Tip: pick “Neon glow” above to make the part itself shine.': 'Tipp: Mit „Neonlicht“ oben leuchtet das Teil selbst.', 'Trail': 'Schweif', 'Trail color': 'Schweiffarbe', 'How long': 'Wie lang',
    'A glowing tail that follows the part when it moves. In your game it shows when you run and jump.': 'Ein leuchtender Schweif, der dem Teil folgt. Im Spiel siehst du ihn beim Rennen und Springen.', 'Outline': 'Umriss', 'Outline color': 'Umrissfarbe',
    'Roblox can show about 30 outlines at one time, so save them for your favorite parts.': 'Roblox zeigt nur etwa 30 Umrisse gleichzeitig. Nimm sie für deine Lieblingsteile.',
    'Spin': 'Kreiseln', 'Which way': 'Richtung', 'Like a top': 'Kreisel', 'Roll': 'Rolle', 'Wheel': 'Rad', 'Swing': 'Schwingen', 'Flap': 'Flattern', 'Nod': 'Nicken', 'Wiggle': 'Wackeln', 'How far': 'Wie weit', 'Fly in a circle': 'Im Kreis fliegen',
    'It circles around the middle of its group.': 'Es kreist um die Mitte seiner Gruppe.', 'It circles around the yellow dot. Move the group away from the dot for a bigger circle.': 'Sie kreist um den gelben Punkt. Schieb die Gruppe weiter weg für einen größeren Kreis.',
    'It circles around the yellow dot. Move the part away from the dot for a bigger circle.': 'Es kreist um den gelben Punkt. Schieb das Teil weiter weg für einen größeren Kreis.', 'Float up and down': 'Auf und ab schweben', 'Jump': 'Hüpfen', 'How high': 'Wie hoch', 'Shake': 'Zittern', 'How much': 'Wie viel',
    'Grow and shrink': 'Größer und kleiner', 'Change color': 'Farbe wechseln', 'Rainbow colors': 'Regenbogenfarben', 'Disco colors': 'Discofarben', 'Fade to a color': 'Farbe überblenden', 'Second color': 'Zweite Farbe', 'Blink': 'Blinken', 'Reset': 'Zurück',
    'Color themes': 'Farbwelten', '🍭 Candy': '🍭 Süßes', 'Jungle': 'Dschungel', 'Gold': 'Gold', 'Shadow': 'Schatten', 'Robot': 'Roboter',
    'Make more': 'Mehr davon', 'In a ring': 'Im Ring', 'In a row': 'In Reihe', 'In a tower': 'Als Turm', 'Sprinkled': 'Verstreut', 'A ring goes around the yellow dot.': 'Ein Ring geht um den gelben Punkt herum.',
    'Do more': 'Noch mehr', 'Twin': 'Zwilling', 'Make a mirrored twin on the other side': 'Einen gespiegelten Zwilling auf der anderen Seite machen', 'Flip': 'Spiegeln', 'Turn it into its mirror picture': 'In sein Spiegelbild verwandeln', 'Copy look': 'Pinsel',
    'Give other parts the same color, material and effects': 'Anderen Teilen dieselbe Farbe, dasselbe Material und dieselben Effekte geben', 'Straighten': 'Gerade', 'Center': 'Mitte', 'Put it exactly in the middle, left to right': 'Genau in die Mitte setzen', 'Bring back': 'Zurückholen',
    'Bring it back to the yellow dot': 'Zurück zum gelben Punkt holen', 'Save as piece': 'Als Stück', 'Keep it to use again in new builds': 'Aufheben und später wieder benutzen', 'Ctrl+D': 'Strg+D', 'Ctrl+G': 'Strg+G', 'Ctrl+Shift+G': 'Strg+Umschalt+G', 'Delete key': 'Entf-Taste',
    'Group name': 'Name der Gruppe', 'These parts are stuck together. Click one of them again to change just that part.': 'Diese Teile kleben zusammen. Klick eins noch mal an, um nur dieses Teil zu ändern.', 'Unstick the parts': 'Teile lösen', 'Move the whole group': 'Ganze Gruppe bewegen',
    'Whole item picked': 'Ganzes Item gewählt', 'Drag the arrows to move, turn or resize them together.': 'Zieh an den Pfeilen, um alles zusammen zu bewegen, zu drehen oder zu vergrößern.', 'Stick together': 'Zusammenkleben',
    'Stuck parts stay together as a group. A group can spin, swing or fly as one.': 'Geklebte Teile bleiben als Gruppe zusammen. Eine Gruppe kann gemeinsam kreiseln, schwingen oder fliegen.',
    'Pick a part': 'Wähle ein Teil', 'Let’s make something!': 'Los, bau etwas!', 'Click any part of your item to change its color, size and effects. Use Join to stick parts together.': 'Klick ein Teil an, um Farbe, Größe und Effekte zu ändern. Mit Kleben hältst du Teile zusammen.',
    'Pick a shape on the left, or grab a ready-made item and make it your own.': 'Hol dir eine Form oder ein fertiges Item und mach es zu deinem.', 'What to build?': 'Was soll ich bauen?', 'Idea': 'Idee', 'Missions': 'Missionen', 'Use it again': 'Nochmal benutzen',
    'Save my item as a piece': 'Als Stück speichern', 'Saved pieces wait under Ready-made, ready to add to your next build.': 'Gespeicherte Stücke warten unter Fertig auf dein nächstes Werk.',
    // toasts
    'Now click other parts to give them the same look. Click Look again to stop.': 'Klick jetzt andere Teile an, damit sie genauso aussehen. Klick nochmal auf Pinsel zum Aufhören.', 'Click all the parts you want to stick together.': 'Klick alle Teile an, die zusammenkleben sollen.',
    'Pick two or more parts first.': 'Wähle erst zwei oder mehr Teile.', 'Stuck together! Click once for the group, click again for one part.': 'Zusammengeklebt! Einmal klicken für die Gruppe, nochmal für ein einzelnes Teil.', 'The parts are free again.': 'Die Teile sind wieder frei.',
    'Move it sideways, away from the yellow dot, then make a ring.': 'Schieb es erst zur Seite, weg vom gelben Punkt. Dann geht der Ring.', 'That file does not look like an Item Maker item.': 'Diese Datei sieht nicht wie ein Item-Maker-Item aus.',
    'Pull an arrow to move just that side of the part.': 'Zieh an einem Pfeil, um nur diese Seite zu bewegen.', 'Click one part. Then pull the arrows on its sides.': 'Klick ein Teil an. Dann zieh an den Pfeilen.', 'Click the part with the look you like first.': 'Klick erst das Teil an, dessen Look dir gefällt.',
    'The dummy is hidden right now.': 'Die Figur ist gerade versteckt.', 'Add a shape first!': 'Füge erst eine Form hinzu!', 'You need two parts or more to stick together.': 'Zum Kleben brauchst du mindestens zwei Teile.', 'Picture saved to your Downloads!': 'Bild in deinen Downloads gespeichert!',
    'Fresh start! (Undo brings the old item back)': 'Neuer Anfang! (Zurück holt das alte Item wieder)', 'Add a shape first, then send it to Roblox!': 'Füge erst eine Form hinzu, dann ab nach Roblox!', 'Nothing to save yet!': 'Es gibt noch nichts zu speichern!', 'Saved to your shelf!': 'Ins Regal gestellt!',
    'The shelf is full. Delete an old item first.': 'Das Regal ist voll. Lösche erst ein altes Item.', 'This item could not be added.': 'Dieses Item konnte nicht hinzugefügt werden.', 'No room left. Delete an old piece first.': 'Kein Platz mehr. Lösche erst ein altes Stück.',
    'This piece is empty.': 'Dieses Stück ist leer.', 'Build something first, then save it as a piece!': 'Bau erst etwas, dann speichere es als Stück!', 'Piece deleted.': 'Stück gelöscht.',
    // missions and ideas
    'Add a shape': 'Füge eine Form hinzu', 'Paint a part': 'Male ein Teil an', 'Pull a side with Model': 'Zieh eine Seite mit Modell', 'Switch on an effect': 'Schalte einen Effekt ein', 'Stick parts together': 'Klebe Teile zusammen', 'Make a twin or make more': 'Mach einen Zwilling oder mehr',
    'Take a photo': 'Mach ein Foto', 'Send it to Roblox': 'Sende es an Roblox', 'All stars earned! You are a master maker!': 'Alle Sterne gesammelt! Du bist Meister-Bauer!', 'My missions': 'Meine Missionen',
    'You earned every star. You are a master maker! 🏆': 'Du hast alle Sterne. Du bist Meister-Bauer! 🏆', 'Try each thing once to earn its star.': 'Probier alles einmal aus und sammle die Sterne.', 'Keep building': 'Weiterbauen', 'Give me an idea': 'Gib mir eine Idee', 'I will build it!': 'Das baue ich!', 'Another idea': 'Andere Idee',
    // send to Roblox
    'Tool (you hold it)': 'Werkzeug (du hältst es)', 'Prop (you place it)': 'Deko (du stellst sie hin)', 'Accessory (you wear it)': 'Accessoire (du trägst es)', 'In the Explorer list, drag your item into': 'Zieh dein Item in der Explorer-Liste auf',
    '. Now every player gets it in their backpack.': '. Jetzt bekommt es jeder Spieler in den Rucksack.', 'Your prop is now in the': 'Deine Deko ist jetzt im', '. Move it where you want it in your game.': '. Schieb sie dorthin, wo du sie haben willst.', '. Now every player wears it.': '. Jetzt trägt es jeder Spieler.',
    'Works with R6 and R15 avatars.': 'Klappt mit R6- und R15-Avataren.', 'Download my item': 'Mein Item herunterladen', 'Send it to my computer': 'An meinen Computer senden', 'Open ': 'Öffne ', 'and open your game (or make a new Baseplate).': 'und dein Spiel (oder eine neue Baseplate).',
    'Drag the file from your Downloads folder into the 3D world in Studio. (Or right-click Workspace and pick': 'Zieh die Datei aus deinem Downloads-Ordner in die 3D-Welt in Studio. (Oder Rechtsklick auf Workspace und', 'Press ': 'Drücke ', 'and see your item in the game!': 'und sieh dein Item im Spiel!',
    'Download .obj mesh': '.obj-Modell herunterladen', 'For Blender and other 3D tools (shape only).': 'Für Blender und andere 3D-Programme (nur die Form).', 'Close': 'Schließen',
    'Roblox Studio': 'Roblox Studio', 'StarterPack': 'StarterPack', 'Workspace': 'Workspace', 'Play': 'Play', 'Insert From File': 'Insert From File', 'StarterPlayer → StarterCharacterScripts': 'StarterPlayer → StarterCharacterScripts',
    // shelf and pieces
    'Your work saves by itself while you build. Put finished items on the shelf to keep them. “Open” swaps to that item, “Add” puts it into what you are building now.': 'Beim Bauen wird alles von selbst gespeichert. Stell fertige Items ins Regal, um sie zu behalten. „Öffnen“ wechselt zu dem Item, „Dazu“ baut es in dein jetziges ein.',
    'Put this item on the shelf': 'Dieses Item ins Regal stellen', 'Save as file': 'Als Datei speichern', 'Open a file': 'Datei öffnen', 'Open': 'Öffnen', 'Add it to what you are building now': 'In dein jetziges Werk einbauen', 'Your shelf is empty.': 'Dein Regal ist leer.',
    'Name of the piece': 'Name des Stücks', 'Save as a piece': 'Als Stück speichern', 'A piece is kept on this computer. You can add it to any new build with one click.': 'Ein Stück bleibt auf diesem Gerät. Du kannst es mit einem Klick überall einbauen.', 'Just the part I picked': 'Nur das gewählte Teil', 'My whole item': 'Mein ganzes Item',
    'Save piece': 'Stück speichern', 'Cancel': 'Abbrechen', 'Really delete it?': 'Wirklich löschen?', 'Add to this build': 'Hier einbauen', 'Start a new build with it': 'Neues Werk damit anfangen', 'Save it as a file to keep it safe or give it to a friend': 'Als Datei sichern oder Freunden geben',
    // help
    'Welcome to Item Maker!': 'Willkommen beim Item Maker!', 'How it works': 'So geht’s', 'Build hats, wings, swords, pets and more for your own Roblox games.': 'Baue Hüte, Flügel, Schwerter, Haustiere und mehr für deine eigenen Roblox-Spiele.',
    'Add shapes.': 'Formen holen.', 'Click shapes on the left, or start with a ready-made item.': 'Klick links Formen an oder starte mit einem fertigen Item.', 'Put them in place.': 'An den richtigen Platz.',
    'Drag the colored arrows. Use Move, Turn and Size on the left. Drag the empty space to look around, scroll to zoom.': 'Zieh an den bunten Pfeilen. Links gibt es Bewegen, Drehen und Größe. Zieh am leeren Platz, um dich umzusehen, und scroll zum Zoomen.', 'Model them.': 'Modellieren.',
    'Press Model and pull the arrow on any side of a part. Only that side moves, so you can make a part longer, flatter or fatter exactly where you want.': 'Drück Modell und zieh an einem Pfeil. Nur diese Seite bewegt sich. So wird ein Teil genau dort länger, flacher oder dicker, wo du willst.', 'Make it awesome.': 'Mach es toll.',
    'Pick colors, Neon glow, particles, trails, spinning and more on the right. Use Look to copy a look onto other parts.': 'Rechts gibt es Farben, Neonlicht, Partikel, Schweife, Bewegung und mehr. Mit dem Pinsel malst du einen Look auf andere Teile.', 'Stick parts together.': 'Teile zusammenkleben.',
    'Press Join, click the parts, then press “Stick together”. Now they move as one.': 'Drück Kleben, klick die Teile an und dann „Zusammenkleben“. Jetzt bewegen sie sich gemeinsam.', 'Use it again.': 'Nochmal benutzen.', 'Press “Save as piece” to keep a creation. It waits under Ready-made for your next build.': 'Mit „Als Stück“ behältst du ein Werk. Es wartet unter Fertig auf dich.',
    'Send to Roblox.': 'An Roblox senden.', 'Press the green button and follow the steps.': 'Drück den Raketen-Knopf und folge den Schritten.', 'Handy keys:': 'Praktische Tasten:', 'tools ·': 'Werkzeuge ·', 'tiny steps ·': 'kleine Schritte ·', 'find ·': 'finden ·', 'undo ·': 'zurück ·', 'copy ·': 'kopieren ·',
    '+click pick more ·': '+Klick mehr wählen ·', 'stick together ·': 'kleben ·', 'remove': 'löschen', 'Ctrl': 'Strg', 'Shift': 'Umschalt', 'Let’s build!': 'Los geht’s!', 'Got it': 'Alles klar',
    // settings, themes, updates
    'Language': 'Sprache', 'Light and dark': 'Hell und dunkel', 'Bright mode': 'Hell', 'Dark mode': 'Dunkel', 'Like my device': 'Wie mein Gerät', 'Themes': 'Themen', 'Choose a theme': 'Thema aussuchen', 'Sounds': 'Töne', 'Pro mode': 'Profi-Modus', 'Show extra controls for experts': 'Zeigt Extra-Regler für Profis',
    'More': 'Mehr', 'Updates': 'Updates', 'Check for updates': 'Nach Updates suchen', 'Looking for a new version…': 'Ich suche eine neue Version …', 'You have the newest version!': 'Du hast die neueste Version!', 'Download the update': 'Update herunterladen',
    'Could not reach GitHub. Are you connected to the internet?': 'GitHub ist nicht erreichbar. Bist du mit dem Internet verbunden?', 'There is no published version yet.': 'Es gibt noch keine veröffentlichte Version.',
    'Your browser downloads the new app. Open the file and press Install. Your items stay.': 'Dein Browser lädt die neue App. Öffne die Datei und tippe auf Installieren. Deine Items bleiben da.',
    'Unzip the file over your old Item Maker folder, then open index.html again. Your items stay.': 'Entpacke die Datei in deinen alten Item-Maker-Ordner und öffne index.html neu. Deine Items bleiben da.',
    'Themes change how Item Maker looks. Your item keeps its colors.': 'Themen ändern, wie der Item Maker aussieht. Dein Item behält seine Farben.', 'My themes': 'Meine Themen', 'New theme': 'Neues Thema', 'Back to settings': 'Zu den Einstellungen', 'Classic': 'Klassisch', 'Ocean': 'Ozean', 'Lava': 'Lava', 'Lavender': 'Lavendel',
    'Make a copy to change': 'Kopieren und ändern', 'Theme editor': 'Themen-Editor', 'Everything changes right away, so you can see how it looks.': 'Alles ändert sich sofort, damit du siehst, wie es aussieht.', 'Name of the theme': 'Name des Themas', 'My theme': 'Mein Thema',
    'Buttons': 'Knöpfe', 'Highlights': 'Hervorhebungen', 'Send button': 'Sende-Knopf', 'Surprise button': 'Zufalls-Knopf', 'Panels': 'Flächen', '3D background': '3D-Hintergrund', 'Random colors': 'Zufallsfarben', 'Save theme': 'Thema speichern', 'Theme saved!': 'Thema gespeichert!', 'Theme deleted.': 'Thema gelöscht.',
    'The theme list is full. Delete an old theme first.': 'Die Themenliste ist voll. Lösche erst ein altes Thema.',
    'the group': 'die Gruppe', 'them': 'sie', 'everything': 'alles', 'your whole item': 'dein ganzes Item',
  };
  // a hyphen inside a shape name only marks where a narrow tile may break the word
  Object.keys(DE).forEach(k => { DE[k] = DE[k].replace(/^(\p{Lu}\p{Ll}+)-(\p{Ll}+)$/u, '$1\u00ad$2'); });
  const up = s => s.charAt(0).toUpperCase() + s.slice(1);
  const SIDE = { top: 'obere', bottom: 'untere', left: 'linke', right: 'rechte', front: 'vordere', back: 'hintere' };
  const PATTERNS = [
    [/^(.+) added! Drag the arrows to move it\.$/, m => T(m[1]) + ' ist da! Zieh an den Pfeilen zum Bewegen.'],
    [/^(.+) added! Drag the arrows to put it in place\.$/, m => T(m[1]) + ' ist da! Zieh an den Pfeilen, bis es passt.'],
    [/^(.+) added!$/, m => T(m[1]) + ' ist da!'],
    [/^Surprise: (.+)! Change anything you like\.$/, m => 'Überraschung: ' + T(m[1]) + '! Ändere, was du willst.'],
    [/^Made (\d+)! They are stuck together as “(.+)”\.$/, m => m[1] + ' Stück! Sie kleben zusammen als „' + T(m[2]) + '“.'],
    [/^⭐ Star earned: (.+)$/, m => '⭐ Stern verdient: ' + T(m[1])],
    [/^Your item is made of (\d+) Roblox parts\. (.+)$/, m => 'Dein Item besteht aus ' + m[1] + ' Roblox-Teilen. ' + (/^That is a lot/.test(m[2]) ? 'Das ist sehr viel und kann ein Spiel langsam machen.' : /quite/.test(m[2]) ? 'Das ist schon ziemlich viel.' : 'Das ist schön leicht.')],
    [/^Paint (.+) in these colors$/, m => up(T(m[1])) + ' in diesen Farben anmalen'],
    [/^🎨 Paint (.+)$/u, m => '🎨 ' + up(T(m[1])) + ' anmalen'],
    [/^🧱 Make .+ from$/u, () => '🧱 Material'],
    [/^🔗 Group of (\d+) parts$/u, m => '🔗 Gruppe aus ' + m[1] + ' Teilen'],
    [/^(\d+) parts picked$/, m => m[1] + ' Teile gewählt'],
    [/^Just the (\d+) parts I picked$/, m => 'Nur die ' + m[1] + ' gewählten Teile'],
    [/^(\d+) parts?$/, m => m[1] + (m[1] === '1' ? ' Teil' : ' Teile')],
    [/^🔗 Part of “(.+)”$/u, m => '🔗 Teil von „' + T(m[1]) + '“'],
    [/^Add an? (.+)$/, m => T(m[1]) + ' hinzufügen'],
    [/^Add (.+) to this build$/, m => T(m[1]) + ' hier einbauen'],
    [/^Add (.+)$/, m => T(m[1]) + ' hinzufügen'],
    [/^(\d+) items$/, m => m[1] + ' Items'],
    [/^Options for (.+)$/, m => 'Optionen für ' + T(m[1])],
    [/^Push the (\w+) side in$/, m => 'Die ' + SIDE[m[1]] + ' Seite reindrücken'],
    [/^Pull the (\w+) side out$/, m => 'Die ' + SIDE[m[1]] + ' Seite rausziehen'],
    [/^(Top|Bottom|Left|Right|Front|Back) side( bigger| smaller)?$/, m => up(SIDE[m[1].toLowerCase()]) + ' Seite' + (m[2] ? m[2] === ' bigger' ? ' größer' : ' kleiner' : '')],
    [/^Color (#\w+)$/, m => 'Farbe ' + m[1]],
    [/^(.+) ([XYZ])$/, m => T(m[1]) + ' ' + m[2]],
    [/^Send “(.+)” to Roblox$/, m => '„' + T(m[1]) + '“ an Roblox senden'],
    [/^Saved (.+) to your Downloads$/, m => m[1] + ' liegt in deinen Downloads'],
    [/^You get a file called (\S+?)(\. Roblox Studio runs.*)?$/, m => 'Du bekommst die Datei ' + m[1] + (m[2] ? '. Roblox Studio läuft auf einem Computer, also schick die Datei dorthin (Mail, Drive, Kabel).' : '')],
    [/^Your item uses (\d+) Roblox parts\. .+$/, m => 'Dein Item benutzt ' + m[1] + ' Roblox-Teile. Für Bewegung und Farbwechsel steckt schon ein kleines Skript in der Datei. Das ist für Spiele, die du in Roblox Studio baust. Um Items im Marketplace zu verkaufen, verlangt Roblox weitere Schritte.'],
    [/^Opened (.+)$/, m => T(m[1]) + ' geöffnet'],
    [/^Saved! Find “(.+)” under My pieces\.$/, m => 'Gespeichert! Du findest „' + T(m[1]) + '“ unter Meine Stücke.'],
    [/^Delete (.+)$/, m => T(m[1]) + ' löschen'],
    [/^Edit (.+)$/, m => T(m[1]) + ' bearbeiten'],
    [/^Version (.+) is here!$/, m => 'Version ' + m[1] + ' ist da!'],
    [/^This is version (.+)$/, m => 'Das ist Version ' + m[1]],
    [/^(Group|Star|Light) (\d+)$/, m => T(m[1]) + ' ' + m[2]],
    [/^(.+) copy$/, m => T(m[1]) + ' Kopie'],
    [/^(.+) twin$/, m => T(m[1]) + ' Zwilling'],
  ];
  let lang = 'en';
  const missing = new Set();   // texts without a translation, for checking: RIM.missing
  const has = s => Object.prototype.hasOwnProperty.call(DE, s);
  function find(s) {
    if (has(s)) return DE[s];
    for (const [re, fn] of PATTERNS) { const m = re.exec(s); if (m) return fn(m); }
    return null;
  }
  function T(s) {
    if (lang === 'en' || typeof s !== 'string' || !/\p{L}{2}/u.test(s) || s[0] === '#') return s;
    if (has(s)) return DE[s];
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s); let r = find(m[2]);
    if (r == null) { const e = /^([^\p{L}\d“„.+(]+)([\s\S]+)$/u.exec(m[2]); if (e) { r = find(e[2]); if (r != null) r = e[1] + r; } }
    if (r == null) { missing.add(s); return s; }
    return m[1] + r + m[3];
  }
  Object.assign(window.RIM, { T, missing, getLang: () => lang, setLang: l => { lang = l === 'de' ? 'de' : 'en'; document.documentElement.lang = lang; } });
})();
