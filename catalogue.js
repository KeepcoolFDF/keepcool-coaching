// Liste de base : nom | muscles | machine ou matériel | consignes séparées par ;
// Les coachs cachent ensuite ce qui n'existe pas dans leur club.
"use strict";
const CATALOGUE=`
Vélo|Cardio|Vélo|Selle à hauteur de hanche;Jambe presque tendue en bas
Vélo semi-allongé|Cardio|Vélo semi-allongé|Dos collé au dossier;Genou légèrement plié en fin de poussée
Biking|Cardio|Vélo de biking|Selle à hauteur de hanche;Serre bien la molette avant de partir
Tapis de course|Cardio|Tapis de course|Regarde devant toi;Accroche la clé de sécurité
Tapis incliné|Cardio|Tapis de course|Règle la pente avant d'accélérer;Ne te tiens pas aux barres
Elliptique|Cardio|Elliptique|Buste droit;Pousse et tire avec les bras
Rameur|Cardio|Rameur|Les jambes d'abord, puis le dos, puis les bras;Retour deux fois plus lent
Stepper|Cardio|Stepper|Pied entier sur la marche;Sans t'appuyer sur les barres
Escalier|Cardio|Simulateur d'escalier|Buste droit;Monte marche par marche
SkiErg|Cardio|SkiErg|Tire avec le ventre et les bras;Genoux souples
Air bike|Cardio|Air bike|Pousse et tire en même temps que tu pédales
Vélo à bras|Cardio|Vélo à bras|Axe à hauteur des épaules;Dos droit, sans te balancer
Corde à sauter|Cardio|Corde à sauter|Petits sauts sur l'avant du pied;Poignets souples
Presse à cuisses|Quadriceps|Presse à cuisses|Genoux à angle droit au départ;Bas du dos collé au dossier;Ne verrouille pas les genoux
Presse horizontale|Quadriceps|Presse horizontale|Pieds à plat, largeur du bassin;Ne verrouille pas les genoux
Hack squat|Quadriceps|Hack squat|Dos plaqué;Descends sans décoller les talons
Leg extension|Quadriceps|Leg extension|Genoux alignés avec l'axe;Marque un temps en haut
Squat à la Smith machine|Quadriceps|Smith machine|Pieds légèrement en avant;Dos droit
Squat barre|Quadriceps|Barre et rack|Barre sur le haut du dos;Genoux dans l'axe des pieds;Règle les sécurités
Squat gobelet|Quadriceps|Haltères|Haltère contre la poitrine;Buste droit
Squat au poids du corps|Quadriceps|Sans matériel|Fesses en arrière;Talons au sol
Fentes avant|Quadriceps|Haltères|Grand pas;Genou arrière près du sol
Fentes marchées|Quadriceps|Haltères|Buste droit;Pousse dans le talon avant
Squat bulgare|Quadriceps|Haltères|Pied arrière sur le banc;Descends à la verticale
Montée sur box|Quadriceps|Box|Pied entier sur la box;Redescends en contrôlant
Chaise au mur|Quadriceps|Sans matériel|Dos au mur;Genoux à angle droit
Leg curl assis|Ischios|Leg curl assis|Genoux alignés avec l'axe;Freine le retour
Leg curl allongé|Ischios|Leg curl allongé|Hanches collées au banc;Freine le retour
Soulevé de terre|Ischios|Barre et disques|Dos plat;Barre près des jambes;Pousse dans le sol
Soulevé de terre roumain|Ischios|Barre et disques|Recule les hanches;Dos plat;Genoux souples
Good morning|Ischios|Barre et rack|Charge légère;Dos plat
Hip thrust|Fessiers|Barre et banc|Haut du dos sur le banc;En haut, tibias à la verticale
Hip thrust machine|Fessiers|Machine à hip thrust|Sangle bien serrée;Marque un temps en haut
Pont fessier|Fessiers|Sans matériel|Talons près des fesses;Serre en haut
Extension de hanche à la machine|Fessiers|Machine à fessiers|Ventre serré;Sans cambrer
Kickback à la poulie|Fessiers|Poulie|Buste fixe;Mouvement lent
Abducteurs à la machine|Fessiers|Machine à abducteurs|Dos collé;Freine le retour
Adducteurs à la machine|Adducteurs|Machine à adducteurs|Amplitude sans douleur;Freine l'ouverture
Mollets debout|Mollets|Machine à mollets|Monte le plus haut possible;Descends lentement
Mollets assis|Mollets|Machine à mollets assis|Avant du pied sur l'appui;Pause en haut
Mollets à la presse|Mollets|Presse à cuisses|Avant du pied sur le plateau;Genoux souples, sécurité en place
Développé couché|Pectoraux|Barre et banc|Omoplates serrées;Barre au milieu de la poitrine;Demande une parade
Développé couché haltères|Pectoraux|Haltères|Omoplates serrées;Coudes un peu sous les épaules
Développé incliné haltères|Pectoraux|Haltères|Banc à 30 degrés;Descends en contrôlant
Développé assis machine|Pectoraux|Développé assis|Poignées à hauteur de poitrine;Omoplates contre le dossier
Développé incliné machine|Pectoraux|Développé incliné|Poignées en haut de poitrine;Épaules basses
Pec deck|Pectoraux|Pec deck|Coudes souples;Freine l'ouverture
Écarté couché haltères|Pectoraux|Haltères|Coudes souples;Ouvre sans forcer
Écarté à la poulie|Pectoraux|Poulie vis-à-vis|Buste légèrement penché;Serre devant toi
Pompes|Pectoraux|Sans matériel|Corps aligné;Sur les genoux si besoin
Dips|Pectoraux|Barres parallèles|Descends sans douleur à l'épaule;Épaules basses
Dips assistés|Pectoraux|Machine assistée|Genoux ou pieds bien calés;Monte et descends lentement
Tirage vertical|Dos|Tirage vertical|Bloque les cuisses;Tire vers le haut de la poitrine
Tirage vertical prise serrée|Dos|Tirage vertical|Coudes près du corps;Poitrine sortie
Tirage horizontal|Dos|Tirage horizontal|Dos droit;Serre les omoplates
Rowing assis machine|Dos|Rowing machine|Poitrine contre l'appui;Tire avec les coudes
Rowing barre|Dos|Barre et disques|Dos plat;Barre vers le nombril
Rowing haltère un bras|Dos|Haltères|Main et genou sur le banc;Coude près du corps
Rowing en T|Dos|Rowing en T|Dos plat;Freine la descente
Tractions|Dos|Barre de traction|Épaules basses;Monte sans élan
Tractions assistées|Dos|Machine assistée|Genoux ou pieds bien calés;Monte sans élan
Pull-over à la poulie|Dos|Poulie|Bras presque tendus;Ventre serré
Extension lombaire|Lombaires|Banc à lombaires|Remonte jusqu'à l'alignement;Sans à-coups
Développé militaire|Épaules|Barre et disques|Ventre et fessiers serrés;Barre près du visage
Développé épaules haltères|Épaules|Haltères|Dos calé;Coudes un peu en avant
Développé épaules machine|Épaules|Développé épaules|Poignées à hauteur d'épaules;Dos collé
Élévations latérales|Épaules|Haltères|Coudes légèrement pliés;Arrête-toi à hauteur d'épaule
Élévations latérales machine|Épaules|Machine à élévations latérales|Coudes contre les appuis;Descends lentement
Élévations frontales|Épaules|Haltères|Sans élan;Jusqu'à hauteur d'épaule
Oiseau haltères|Épaules|Haltères|Buste penché, dos plat;Ouvre avec les coudes
Oiseau machine|Épaules|Pec deck|Poitrine contre l'appui;Freine le retour
Face pull|Épaules|Poulie|Tire vers le visage;Coudes hauts
Curl haltères|Biceps|Haltères|Coudes fixes;Descends lentement
Curl marteau|Biceps|Haltères|Pouces vers le haut;Coudes fixes
Curl barre|Biceps|Barre et disques|Sans balancer le buste
Curl à la poulie|Biceps|Poulie|Coudes près du corps
Curl au pupitre|Biceps|Pupitre Larry Scott|Bras à plat sur l'appui;Ne verrouille pas en bas
Curl machine|Biceps|Machine à biceps|Coudes alignés avec l'axe
Extension triceps à la poulie|Triceps|Poulie|Coudes collés au corps;Tends complètement
Extension triceps à la corde|Triceps|Poulie|Écarte la corde en bas;Coudes fixes
Barre au front|Triceps|Barre EZ|Coudes serrés;Descends lentement
Extension triceps nuque|Triceps|Haltères|Coudes vers le haut;Ventre serré
Triceps machine|Triceps|Machine à triceps|Épaules basses;Freine le retour
Crunch|Abdos / gainage|Sans matériel|Enroule le haut du dos;Ne tire pas sur la nuque
Sit-up|Abdos / gainage|Sans matériel|Pieds à plat;Déroule le dos en redescendant;Ne tire pas sur la nuque
Crunch machine|Abdos / gainage|Machine à abdos|Enroule le buste;Souffle en serrant
Crunch à la poulie|Abdos / gainage|Poulie|Hanches fixes;Enroule le dos
Relevé de jambes|Abdos / gainage|Chaise romaine|Bas du dos collé;Sans élan
Relevé de jambes V-Crunch|Abdos / gainage|V-Crunch|Bassin contre l'appui, buste droit;Pieds sur les barres, monte lentement;Barre des pieds plus haute : plus facile;Mains plus loin du corps : plus facile
Rotation du buste machine|Abdos / gainage|Machine à rotation|Charge légère;Mouvement lent
Russian twist|Abdos / gainage|Sans matériel|Dos droit;Tourne les épaules
Planche|Abdos / gainage|Sans matériel|Coudes sous les épaules;Corps aligné
Planche latérale|Abdos / gainage|Sans matériel|Coude sous l'épaule;Hanches hautes
Dead bug|Abdos / gainage|Sans matériel|Bas du dos collé au sol;Bras et jambe opposés
Bird dog|Abdos / gainage|Sans matériel|Dos plat;Allonge bras et jambe opposés
Roue abdominale|Abdos / gainage|Roue abdominale|Ventre serré;Ne creuse pas le dos
Mountain climber|Abdos / gainage|Sans matériel|Épaules au-dessus des mains;Hanches basses
Burpees|Corps entier|Sans matériel|Pose les mains à plat;Ventre serré
Kettlebell swing|Corps entier|Kettlebell|Plie les hanches, pas les genoux;Bras tendus et détendus, l'élan vient des hanches;La cloche flotte à hauteur de poitrine;Dos plat
Soulevé de terre kettlebell|Corps entier|Kettlebell|Dos plat;Pousse dans le sol
Wall ball|Corps entier|Médecine ball|Squat puis lance;Réceptionne en souplesse
Battle rope|Corps entier|Corde ondulatoire|Genoux souples;Ventre serré
Marche du fermier|Corps entier|Kettlebell|Buste droit;Petits pas
Box jump|Corps entier|Box|Réception souple;Redescends en marchant
Tirage TRX|Corps entier|TRX|Corps aligné;Serre les omoplates
Thruster|Corps entier|Barre ou haltères|Descends comme un squat, dos droit;Pousse la charge avec l'élan des jambes;Garde les talons au sol
Chest press debout|Pectoraux|Lady Corner|Un pied devant, un pied derrière;Poignées à hauteur de poitrine;Abdos serrés, dos droit
Machine à squat|Quadriceps|Lady Corner|Épaules calées sous les appuis, mains sur les poignées;Genoux dans l'axe des pieds;Talons au sol
Tirage horizontal debout|Dos|Lady Corner|Poitrine contre l'appui, genoux souples;Tire les coudes en arrière;Épaules basses
Extension triceps debout|Triceps|Lady Corner|Un pied devant, un pied derrière;Mains sur les poignées, de chaque côté du corps;Tends les bras vers le bas, sans à-coup
Extension de hanche debout|Fessiers|Lady Corner|Avant-bras sur l'appui, dos droit;Talon sur le rouleau, pousse jusqu'à jambe presque tendue;Toutes les répétitions d'un côté, puis de l'autre;Abdos serrés
Étirement des hanches|Mobilité / étirements|Tapis de sol|Un genou au sol;Buste droit
Étirement du dos|Mobilité / étirements|Tapis de sol|Fesses vers les talons;Bras loin devant
Étirement des ischios|Mobilité / étirements|Tapis de sol|Dos long;Sans à-coups
Étirement des quadriceps|Mobilité / étirements|Sans matériel|Genoux serrés;Tiens-toi à un appui
Étirement des mollets|Mobilité / étirements|Sans matériel|Talon arrière au sol;Jambe arrière tendue
Étirement des pectoraux|Mobilité / étirements|Sans matériel|Avant-bras au mur;Tourne doucement le buste
Mobilité des épaules|Mobilité / étirements|Élastique|Bras tendus;Amplitude sans douleur
Chat-vache|Mobilité / étirements|Tapis de sol|Arrondis puis creuse;Au rythme de la respiration
Rouleau de massage|Mobilité / étirements|Rouleau|Mouvement lent;Évite les articulations
Retour au calme|Mobilité / étirements|Tapis de course|Baisse la vitesse petit à petit;Respire par le nez
Cours Full Body|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Full Body
Cours Abdos|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Abdos
Cours Action!|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Action!
Cours Step|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Step;Règle la hauteur de ton step
Cours Cuisses & Fessiers|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Cuisses & Fessiers
Cours Danse|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Danse
Cours Étirements|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Étirements;Sans à-coups
Cours Gym|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Gym
Cours Pilates|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Pilates
Cours Power Yoga|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Power Yoga
Cours Post Natal|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Post Natal;Reprends avec l'accord de ton médecin ou de ta sage-femme
Cours Ballons & Bosu|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Ballons & Bosu;Prépare ton ballon ou ton Bosu
Cours Barre au Sol|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Barre au Sol
Cours HIIT|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie HIIT
Cours Cardio Boxe|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Cardio Boxe
Cours Trek|Cours vidéo|Studio vidéo|Sur l'écran du studio, choisis la catégorie Trek
Cours Bike|Cours vidéo|Studio bike|Règle ta selle à hauteur de hanche;Lance ton cours sur l'écran du studio
Cours Elliptique|Cours vidéo|Studio elliptique|Buste droit;Lance ton cours sur l'écran du studio
`.trim().split('\n').map(l=>{const[nom,zone,machine,k]=l.split('|');return{nom,zone,machine,consignes:(k||'').split(';').filter(Boolean)}});
// Ajoutés après la première liste : un bouton les propose aux clubs qui l'ont déjà importée
const NOUVEAUX=['Vélo à bras','Thruster','Sit-up','Chest press debout','Machine à squat','Tirage horizontal debout','Extension triceps debout','Extension de hanche debout','Relevé de jambes V-Crunch','Cours Full Body','Cours Abdos','Cours Action!','Cours Step','Cours Cuisses & Fessiers','Cours Danse','Cours Étirements','Cours Gym','Cours Pilates','Cours Power Yoga','Cours Post Natal','Cours Ballons & Bosu','Cours Barre au Sol','Cours HIIT','Cours Cardio Boxe','Cours Trek','Cours Bike','Cours Elliptique'];
// Consignes de la version 2.2 écrites avant d'avoir vu les machines : remplacées si personne n'y a touché
const PERIMEES={'Chest press debout':"Dos contre l'appui;Poignées à hauteur de poitrine;Abdos serrés",'Machine à squat':"Épaules bien calées sous les appuis;Genoux dans l'axe des pieds;Talons au sol",'Tirage horizontal debout':"Poitrine contre l'appui;Serre les omoplates;Épaules basses",'Extension triceps debout':"Coudes près du corps, sans bouger;Tends sans à-coup;Buste droit"};
