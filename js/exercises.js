// Bibliothèque d'exercices.
// Une ligne = nom | nom français ou précision | champs | muscles | illustration | matériel
// Champs : r répétitions, k kilos, m mètres, c calories, s temps, h hauteur (cm)

export const FAMILIES = {
  halt: 'Haltérophilie', jambes: 'Jambes', charniere: 'Dos et chaîne arrière', pousse: 'Poussée', tirage: 'Tirage', bras: 'Bras et épaules',
  gym: 'Gymnastique', abdos: 'Abdos et gainage', cardio: 'Cardio et machines', portes: 'Portés et strongman', full: 'Corps entier', mob: 'Mobilité et étirements',
};
export const GEAR = {
  barre: 'Barre', halteres: 'Haltères', kettlebell: 'Kettlebell', corps: 'Poids du corps', ballon: 'Ballon', sac: 'Sandbag', box: 'Box',
  barrefixe: 'Barre fixe', anneaux: 'Anneaux', machine: 'Machine', elastique: 'Élastique', corde: 'Corde', traineau: 'Traîneau', autre: 'Autre matériel',
};

const RAW = {
  halt: `
Clean|Épaulé complet|rk|Corps entier|clean//bar|barre
Power clean|Épaulé debout|rk|Corps entier|clean//bar/power|barre
Hang clean|Épaulé départ cuisses|rk|Corps entier|clean//bar/hang|barre
Hang power clean|Épaulé debout départ cuisses|rk|Corps entier|clean//bar/hang,power|barre
Squat clean|Épaulé en squat|rk|Corps entier|clean//bar|barre
Clean and jerk|Épaulé-jeté|rk|Corps entier|cleanjerk//bar|barre
Snatch|Arraché complet|rk|Corps entier|snatch//bar|barre
Power snatch|Arraché debout|rk|Corps entier|snatch//bar/power|barre
Hang snatch|Arraché départ cuisses|rk|Corps entier|snatch//bar/hang|barre
Hang power snatch|Arraché debout départ cuisses|rk|Corps entier|snatch//bar/hang,power|barre
Push press|Poussée avec les jambes|rk|Épaules, triceps, jambes|pushpress//bar|barre
Push jerk|Jeté sans fente|rk|Épaules, triceps, jambes|pushjerk//bar|barre
Split jerk|Jeté en fente|rk|Épaules, triceps, jambes|splitjerk//bar|barre
Clean pull|Tirage d’épaulé|rk|Dos, fessiers, trapèzes|highpull//bar|barre
Snatch high pull|Tirage haut d’arraché|rk|Dos, fessiers, trapèzes|highpull//bar|barre
Snatch balance|Chute d’arraché|rk|Épaules, jambes|squat/over/bar|barre
Cluster|Épaulé + thruster|rk|Corps entier|cluster//bar|barre
Bear complex|Épaulé, squat, développé, squat, développé|rk|Corps entier|cluster//bar|barre
Dumbbell snatch|Arraché haltère|rk|Corps entier|dbsnatch//db1|halteres
Dumbbell clean|Épaulé haltères|rk|Corps entier|clean//db/power|halteres
Dumbbell hang clean and jerk|Épaulé-jeté haltères|rk|Corps entier|pushjerk//db|halteres
Kettlebell clean|Épaulé kettlebell|rk|Corps entier|clean/onerack/kbrack/power|kettlebell
Kettlebell snatch|Arraché kettlebell|rk|Corps entier|dbsnatch//kbup|kettlebell
Sandbag clean|Épaulé sandbag|rk|Corps entier|clean/hug/bag/power|sac`,
  jambes: `
Air squat|Squat au poids du corps|r|Quadriceps, fessiers|squat/front|corps
Back squat|Squat barre sur la nuque|rk|Quadriceps, fessiers|squat/back/bar|barre
Front squat|Squat barre devant|rk|Quadriceps, fessiers, dos|squat/rack/bar|barre
Overhead squat|Squat barre au-dessus de la tête|rk|Jambes, épaules, gainage|squat/over/bar|barre
Goblet squat|Squat charge contre la poitrine|rk|Quadriceps, fessiers|squat/goblet/kbup|kettlebell
Box squat|Squat sur box|rk|Quadriceps, fessiers|boxsquat/back/bar|barre
Zercher squat|Squat barre au creux des coudes|rk|Quadriceps, fessiers, dos|squat/zercher/bar|barre
Dumbbell squat|Squat haltères|rk|Quadriceps, fessiers|squat/down/db|halteres
Dumbbell front squat|Squat haltères aux épaules|rk|Quadriceps, fessiers|squat/rack/db|halteres
Kettlebell front rack squat|Squat kettlebells aux épaules|rk|Quadriceps, fessiers|squat/rack/kbrack|kettlebell
Sandbag squat|Squat avec sandbag|rk|Quadriceps, fessiers, dos|squat/hug/bag|sac
Pause squat|Squat avec arrêt en bas|rk|Quadriceps, fessiers|squat/back/bar|barre
Tempo squat|Squat lent|rk|Quadriceps, fessiers|squat/back/bar|barre
Jump squat|Squat sauté|r|Quadriceps, mollets|jumpsquat/front|corps
Pistol squat|Squat une jambe|rk|Quadriceps, équilibre|pistol/front|corps
Sissy squat|Squat genoux en avant|r|Quadriceps|sissy/down|corps
Wall sit|Chaise contre le mur|s|Quadriceps|wallsit|corps
Lunge|Fente avant|rk|Quadriceps, fessiers|lunge/hips|corps
Reverse lunge|Fente arrière|rk|Quadriceps, fessiers|lunge/hips|corps
Walking lunge|Fentes marchées|rmk|Quadriceps, fessiers|walklunge/hips|corps
Jumping lunge|Fentes sautées|r|Quadriceps, mollets|jumplunge/hips|corps
Barbell lunge|Fentes barre sur la nuque|rk|Quadriceps, fessiers|lunge/back/bar|barre
Front rack lunge|Fentes barre devant|rkm|Quadriceps, fessiers, dos|walklunge/rack/bar|barre
Overhead lunge|Fentes barre au-dessus de la tête|rkm|Jambes, épaules|walklunge/over/bar|barre
Dumbbell lunge|Fentes haltères|rkm|Quadriceps, fessiers|walklunge/down/db|halteres
Kettlebell lunge|Fentes kettlebells|rkm|Quadriceps, fessiers|walklunge/down/kb2|kettlebell
Overhead plate lunge|Fentes disque au-dessus de la tête|rkm|Jambes, épaules|walklunge/over/plate|autre
Sandbag lunge|Fentes avec sandbag, station HYROX|mrks|Quadriceps, fessiers, dos|walklunge/hug/bagneck|sac
Lateral lunge|Fente latérale|rk|Adducteurs, fessiers|sidelunge|corps
Cossack squat|Squat latéral alterné|rk|Adducteurs, mobilité|cossack|corps
Bulgarian split squat|Fente pied arrière surélevé|rk|Quadriceps, fessiers|bulgarian/down/db|halteres
Step-up|Montée sur box|rkh|Quadriceps, fessiers|stepup/down|box
Weighted step-up|Montée sur box avec haltères|rkh|Quadriceps, fessiers|stepup/down/db|box
Box jump|Saut sur box|rh|Quadriceps, mollets|boxjump|box
Box jump over|Saut par-dessus la box|rh|Quadriceps, mollets, cardio|boxjump|box
Box step-over|Passage de box en marchant|rkh|Quadriceps, fessiers|boxover/down|box
Dumbbell box step-over|Passage de box avec haltères|rkh|Quadriceps, fessiers|boxover/down/db|box
Broad jump|Saut en longueur|rm|Quadriceps, fessiers|broadjump|corps
Tuck jump|Saut genoux groupés|r|Quadriceps, mollets|tuckjump|corps
Calf raise|Montée sur pointes|rk|Mollets|calf/hips|corps
Weighted calf raise|Mollets avec haltères|rk|Mollets|calf/down/db|halteres
Leg press|Presse à cuisses|rk|Quadriceps, fessiers|legpress|machine
Leg extension|Extension de jambes|rk|Quadriceps|legext|machine
Leg curl|Flexion de jambes|rk|Ischio-jambiers|legcurl|machine`,
  charniere: `
Deadlift|Soulevé de terre|rk|Dos, fessiers, ischio-jambiers|deadlift//bar|barre
Sumo deadlift|Soulevé de terre pieds larges|rk|Fessiers, adducteurs, dos|sumo//bar|barre
Sumo deadlift high pull|Soulevé sumo avec tirage haut|rk|Fessiers, trapèzes, épaules|sumohp//bar|barre
Romanian deadlift|Soulevé roumain|rk|Ischio-jambiers, fessiers|rdl//bar|barre
Stiff-leg deadlift|Soulevé jambes tendues|rk|Ischio-jambiers, dos|rdl//bar|barre
Deficit deadlift|Soulevé surélevé|rk|Dos, fessiers|deadlift//bar|barre
Trap bar deadlift|Soulevé barre hexagonale|rk|Jambes, dos|deadlift//bar|barre
Dumbbell deadlift|Soulevé haltères|rk|Dos, fessiers|deadlift//db|halteres
Dumbbell Romanian deadlift|Soulevé roumain haltères|rk|Ischio-jambiers, fessiers|rdl//db|halteres
Kettlebell deadlift|Soulevé kettlebell|rk|Dos, fessiers|deadlift//kbh|kettlebell
Single-leg deadlift|Soulevé sur une jambe|rk|Ischio-jambiers, équilibre|slrdl//db1|halteres
Good morning|Flexion du buste barre sur le dos|rk|Ischio-jambiers, dos|gm//bar|barre
Kettlebell swing|Swing russe, à hauteur d’épaules|rk|Fessiers, ischio-jambiers|swing//kb|kettlebell
American swing|Swing au-dessus de la tête|rk|Fessiers, épaules|swing/over/kb|kettlebell
One-arm kettlebell swing|Swing un bras|rk|Fessiers, gainage|onehandswing//kb|kettlebell
Dumbbell swing|Swing haltère|rk|Fessiers, ischio-jambiers|swing//db1|halteres
Hip thrust|Poussée de hanches barre|rk|Fessiers|hipthrust//barhip|barre
Glute bridge|Pont fessier|rk|Fessiers|bridge|corps
Single-leg glute bridge|Pont fessier une jambe|r|Fessiers|slbridge|corps
Back extension|Extension lombaire au GHD|rk|Dos, fessiers|backext|machine
Nordic curl|Flexion nordique|r|Ischio-jambiers|nordic|corps
Superman|Extension du dos au sol|rs|Dos|superman|corps`,
  pousse: `
Push-up|Pompe|r|Pectoraux, triceps|pushup|corps
Hand-release push-up|Pompe mains décollées|r|Pectoraux, triceps|pushup|corps
Knee push-up|Pompe sur les genoux|r|Pectoraux, triceps|kneepushup|corps
Incline push-up|Pompe mains surélevées|r|Pectoraux, triceps|inclinepushup|box
Decline push-up|Pompe pieds surélevés|r|Pectoraux, épaules|declinepushup|box
Diamond push-up|Pompe mains serrées|r|Triceps, pectoraux|pushup|corps
Pike push-up|Pompe hanches hautes|r|Épaules, triceps|pike|corps
Weighted push-up|Pompe lestée|rk|Pectoraux, triceps|pushup//vest|autre
Bench press|Développé couché|rk|Pectoraux, triceps|bench//bar|barre
Close-grip bench press|Développé couché prise serrée|rk|Triceps, pectoraux|bench//bar|barre
Incline bench press|Développé incliné|rk|Haut des pectoraux|incline//bar|barre
Dumbbell bench press|Développé couché haltères|rk|Pectoraux, triceps|bench//db|halteres
Incline dumbbell press|Développé incliné haltères|rk|Haut des pectoraux|incline//db|halteres
Floor press|Développé au sol|rk|Pectoraux, triceps|floorpress//bar|barre
Dumbbell floor press|Développé au sol haltères|rk|Pectoraux, triceps|floorpress//db|halteres
Dumbbell fly|Écarté couché|rk|Pectoraux|fly//db|halteres
Dumbbell pullover|Pull-over|rk|Pectoraux, dos|pullover//db1|halteres
Chest press machine|Presse pectoraux|rk|Pectoraux, triceps|chestpress|machine
Strict press|Développé militaire debout|rk|Épaules, triceps|press//bar|barre
Dumbbell shoulder press|Développé épaules haltères|rk|Épaules, triceps|press//db|halteres
Seated dumbbell press|Développé épaules assis|rk|Épaules, triceps|shoulderseat//db|halteres
Arnold press|Développé Arnold|rk|Épaules|shoulderseat//db|halteres
Dumbbell push press|Push press haltères|rk|Épaules, triceps, jambes|pushpress//db|halteres
Dumbbell push jerk|Jeté haltères|rk|Épaules, triceps, jambes|pushjerk//db|halteres
Kettlebell press|Développé kettlebell|rk|Épaules, triceps|press/onerack/kbup|kettlebell
Landmine press|Développé barre au sol|rk|Épaules, pectoraux|press/onerack/barland|barre
Dip|Dips aux barres parallèles|rk|Triceps, pectoraux|dip|corps
Bench dip|Dips sur banc|r|Triceps|benchdip|corps
Medicine ball chest pass|Passe poitrine contre le mur|rk|Pectoraux, explosivité|ballthrow//ball|ballon`,
  tirage: `
Pull-up|Traction stricte|rk|Dos, biceps|pullup//rig|barrefixe
Kipping pull-up|Traction avec élan|r|Dos, biceps, gainage|kipping//rig|barrefixe
Butterfly pull-up|Traction papillon|r|Dos, biceps, gainage|kipping//rig|barrefixe
Chest-to-bar pull-up|Traction poitrine à la barre|r|Dos, biceps|kipping//rig/c2b|barrefixe
Chin-up|Traction paumes vers soi|rk|Biceps, dos|pullup//rig|barrefixe
Banded pull-up|Traction avec élastique|r|Dos, biceps|pullup//rig,bandtop|elastique
Weighted pull-up|Traction lestée|rk|Dos, biceps|pullup//rig,vest|barrefixe
Jumping pull-up|Traction sautée|r|Dos, jambes|kipping//rig|barrefixe
Negative pull-up|Traction descente lente|r|Dos, biceps|pullup//rig|barrefixe
Ring row|Tirage aux anneaux|r|Dos, biceps|ringrow//rings|anneaux
Bent-over row|Rowing barre buste penché|rk|Dos, biceps|bentrow//bar|barre
Pendlay row|Rowing départ au sol|rk|Dos, biceps|bentrow//bar|barre
Dumbbell row|Rowing haltères|rk|Dos, biceps|bentrow//db|halteres
One-arm dumbbell row|Rowing un bras sur banc|rk|Dos, biceps|benchrow//db1|halteres
Kettlebell row|Rowing kettlebell|rk|Dos, biceps|bentrow/one/kbh|kettlebell
Renegade row|Rowing en planche|rk|Dos, gainage|renegade//db|halteres
Lat pulldown|Tirage vertical à la poulie|rk|Dos, biceps|latpull|machine
Seated cable row|Tirage horizontal à la poulie|rk|Dos, biceps|seatrow|machine
Face pull|Tirage vers le visage|rk|Arrière d’épaule|facepull|machine
Banded face pull|Tirage visage à l’élastique|r|Arrière d’épaule|facepull|elastique
Upright row|Tirage menton|rk|Épaules, trapèzes|uprow//bar|barre
Barbell shrug|Haussement d’épaules barre|rk|Trapèzes|shrug//bar|barre
Dumbbell shrug|Haussement d’épaules haltères|rk|Trapèzes|shrug//db|halteres
Rope climb|Montée de corde|rm|Dos, biceps, prise|ropeclimb|corde`,
  bras: `
Barbell curl|Flexion des bras à la barre|rk|Biceps|curl//bar|barre
Dumbbell curl|Flexion des bras haltères|rk|Biceps|curl//db|halteres
Hammer curl|Flexion prise marteau|rk|Biceps, avant-bras|curl/ham/db|halteres
Concentration curl|Flexion assis un bras|rk|Biceps|concurl//db1|halteres
Banded curl|Flexion à l’élastique|r|Biceps|curl//band|elastique
Overhead triceps extension|Extension triceps au-dessus de la tête|rk|Triceps|ohtri//db1|halteres
Skull crusher|Barre au front|rk|Triceps|skull//bar|barre
Triceps pushdown|Extension triceps à la poulie|rk|Triceps|pushdown|machine
Triceps kickback|Extension triceps buste penché|rk|Triceps|kickback//db|halteres
Lateral raise|Élévations latérales|rk|Épaules|latraise//db|halteres
Front raise|Élévations frontales|rk|Épaules|frontraise//db|halteres
Plate front raise|Élévations frontales au disque|rk|Épaules|frontraise//plate|autre
Reverse fly|Oiseau, buste penché|rk|Arrière d’épaule|revfly//db|halteres
Band pull-apart|Écarté à l’élastique|r|Arrière d’épaule|latraise//bandh|elastique
External rotation|Rotation externe d’épaule|rk|Coiffe des rotateurs|extrot//bandh|elastique
Kettlebell halo|Rotation autour de la tête|rk|Épaules, gainage|halo//kbup|kettlebell`,
  gym: `
Bar muscle-up|Muscle-up à la barre|r|Dos, triceps, gainage|muscleup//rig|barrefixe
Ring muscle-up|Muscle-up aux anneaux|r|Dos, triceps, gainage|muscleup//rings|anneaux
Ring dip|Dips aux anneaux|rk|Triceps, pectoraux|dip/ring/rings|anneaux
Toes-to-bar|Pieds à la barre|r|Abdos, prise|t2b//rig|barrefixe
Hanging knee raise|Genoux poitrine suspendu|r|Abdos|kneeraise//rig|barrefixe
Knees-to-elbows|Genoux aux coudes|r|Abdos, prise|kneeraise//rig|barrefixe
Handstand push-up|Pompe en équilibre|r|Épaules, triceps|hspu|corps
Kipping handstand push-up|Pompe en équilibre avec élan|r|Épaules, triceps|hspu///kip|corps
Handstand hold|Équilibre contre le mur|s|Épaules, gainage|handstand//wallh|corps
Handstand walk|Marche sur les mains|ms|Épaules, équilibre|hswalk|corps
Wall walk|Montée au mur|r|Épaules, gainage|wallwalk|corps
L-sit|Équerre en appui|s|Abdos, triceps|lsit|corps
Dead hang|Suspension à la barre|s|Prise, épaules|deadhang//rig|barrefixe
Ring support hold|Maintien en appui aux anneaux|s|Épaules, triceps|dip/ring/rings|anneaux`,
  abdos: `
Sit-up|Relevé de buste|rk|Abdos|situp|corps
Butterfly sit-up|Relevé de buste genoux ouverts|r|Abdos|situp|corps
GHD sit-up|Relevé de buste au GHD|r|Abdos, fléchisseurs de hanche|ghdsitup|machine
Weighted sit-up|Relevé de buste lesté|rk|Abdos|situp//plate|autre
Crunch|Enroulement du buste|r|Abdos|crunch|corps
Bicycle crunch|Crunch vélo|r|Abdos, obliques|bicycle|corps
V-up|Fermeture buste et jambes|r|Abdos|vup|corps
Hollow hold|Position creuse tenue|s|Abdos, gainage|hollow|corps
Hollow rock|Bascule en position creuse|r|Abdos, gainage|hollow/rock|corps
Plank|Planche sur les avant-bras|sk|Gainage|plank|corps
High plank|Planche bras tendus|s|Gainage|highplank|corps
Plank shoulder tap|Planche main à l’épaule|r|Gainage, épaules|shouldertap|corps
Plank jack|Planche pieds écartés-serrés|r|Gainage, cardio|plankjack|corps
Side plank|Planche latérale|s|Obliques|sideplank|corps
Side plank dip|Planche latérale avec descente|r|Obliques|sideplank/dip|corps
Russian twist|Rotation assise|rk|Obliques|russian//ball|ballon
Leg raise|Relevé de jambes au sol|r|Abdos|legraise|corps
Flutter kick|Battements de jambes|rs|Abdos|flutter|corps
Dead bug|Bras et jambe opposés sur le dos|r|Gainage|deadbug|corps
Bird dog|Bras et jambe opposés à quatre pattes|r|Gainage, dos|birddog|corps
Mountain climber|Montées de genoux en planche|rs|Gainage, cardio|mtclimb|corps
Ab wheel rollout|Roulette abdominale|r|Abdos, gainage|abwheel|autre
Pallof press|Anti-rotation à la poulie|rk|Gainage, obliques|pallof|machine
Wood chop|Rotation en diagonale|rk|Obliques|woodchop//ball|ballon
Side bend|Inclinaison latérale|rk|Obliques|sidebend//db1|halteres
Windmill|Moulin kettlebell|rk|Obliques, épaules|windmill//kbup|kettlebell`,
  cardio: `
Run|Course à pied|ms|Jambes, cardio|run|corps
Sprint|Course rapide|ms|Jambes, cardio|run/sprint|corps
Shuttle run|Navettes|rms|Jambes, cardio|run/sprint|corps
Treadmill run|Course sur tapis|ms|Jambes, cardio|tread|machine
Treadmill walk|Marche inclinée sur tapis|ms|Jambes, cardio|tread/walk|machine
Weighted vest run|Course avec gilet lesté|mks|Jambes, cardio|run//vest|autre
Row|Rameur|mcs|Dos, jambes, cardio|row|machine
SkiErg|Ski-ergomètre|mcs|Dos, triceps, cardio|ski|machine
Assault bike|Vélo à air, bras et jambes|cms|Jambes, bras, cardio|bike|machine
Echo bike|Vélo à air Rogue|cms|Jambes, bras, cardio|bike|machine
BikeErg|Vélo ergomètre|mcs|Jambes, cardio|cycle|machine
Cycling|Vélo|ms|Jambes, cardio|cycle|autre
Stair climber|Escalier|msr|Jambes, cardio|stairs|machine
Swimming|Natation|ms|Corps entier, cardio|swim|autre
Walk|Marche|ms|Jambes, cardio|walk|corps
Jump rope|Corde à sauter, sauts simples|rs|Mollets, cardio|jumprope//|corde
Double-under|Double saut à la corde|rs|Mollets, cardio|jumprope/du|corde
Jumping jack|Écarts sautés|rs|Cardio|jack|corps
High knees|Montées de genoux|rs|Cardio, abdos|highknees|corps
Butt kick|Talons-fesses|rs|Cardio, ischio-jambiers|buttkick|corps
Battle rope|Corde ondulatoire|rs|Épaules, cardio|battle|corde
Shadow boxing|Boxe dans le vide|s|Épaules, cardio|box|corps`,
  portes: `
Sled push|Poussée de traîneau, station HYROX|mks|Jambes, cardio|sledpush|traineau
Sled pull|Tirage de traîneau à la corde, station HYROX|mks|Dos, biceps, jambes|sledpull|traineau
Sled drag|Traîneau tracté à la ceinture|mks|Jambes, cardio|sleddrag|traineau
Farmers carry|Marche du fermier, station HYROX|mks|Prise, trapèzes, gainage|farmer//kb2|kettlebell
Dumbbell farmers carry|Marche du fermier haltères|mks|Prise, trapèzes, gainage|farmer//db|halteres
Suitcase carry|Marche une charge d’un côté|mks|Obliques, prise|farmer//kbh|kettlebell
Front rack carry|Marche charge aux épaules|mks|Gainage, dos|walk/rack/kbrack|kettlebell
Overhead carry|Marche charge au-dessus de la tête|mks|Épaules, gainage|walk/over/bar|barre
Dumbbell overhead carry|Marche haltères au-dessus de la tête|mks|Épaules, gainage|walk/over/db|halteres
Sandbag carry|Marche avec sandbag|mks|Gainage, dos|walk/hug/bag|sac
Sandbag run|Course avec sandbag|mks|Jambes, gainage|runload/hug/bagneck|sac
Bear hug carry|Marche sandbag serré contre soi|mks|Gainage, dos|walk/hug/bag|sac
D-ball carry|Marche avec D-ball|mks|Gainage, dos|walk/hug/stone|ballon
Yoke carry|Marche avec le joug|mks|Corps entier|yoke|autre
Sandbag over shoulder|Sandbag par-dessus l’épaule|rk|Dos, fessiers|overshoulder//bag|sac
D-ball over shoulder|D-ball par-dessus l’épaule|rk|Dos, fessiers|overshoulder//stone|ballon
Atlas stone|Pierre d’Atlas|rk|Dos, fessiers|overshoulder//stone|autre
Tire flip|Retournement de pneu|rk|Corps entier|tireflip|autre
Sledgehammer|Masse sur pneu|rk|Épaules, gainage|sledge|autre`,
  full: `
Burpee|Burpee classique|r|Corps entier, cardio|burpee/jump|corps
Burpee broad jump|Burpee avec saut en longueur, station HYROX|mrs|Corps entier, cardio|burpee/broad|corps
Burpee over the bar|Burpee par-dessus la barre|r|Corps entier, cardio|burpee/over|barre
Burpee box jump over|Burpee avec saut de box|rh|Corps entier, cardio|burpee/box|box
Burpee pull-up|Burpee traction|r|Corps entier, dos|burpee/pull|barrefixe
Burpee to target|Burpee cible haute|r|Corps entier, cardio|burpee/jump|corps
Up-down|Burpee sans pompe ni saut|r|Corps entier, cardio|burpee/none|corps
Sprawl|Jeté de jambes|r|Corps entier, cardio|sprawl|corps
Thruster|Squat et développé enchaînés|rk|Corps entier|thruster//bar|barre
Dumbbell thruster|Thruster haltères|rk|Corps entier|thruster//db|halteres
Kettlebell thruster|Thruster kettlebells|rk|Corps entier|thruster//kbrack|kettlebell
Wall ball|Lancer de ballon sur cible, station HYROX|rks|Jambes, épaules, cardio|wallball|ballon
Medicine ball slam|Ballon écrasé au sol|rk|Dos, abdos, cardio|slam//ball|ballon
Medicine ball clean|Épaulé avec ballon|rk|Corps entier|clean/hug/ball|ballon
Devil press|Burpee et arraché haltères|rk|Corps entier, cardio|devilpress//db|halteres
Man maker|Pompe, rowing, épaulé, thruster|rk|Corps entier|manmaker//db|halteres
Turkish get-up|Relevé turc|rk|Corps entier, épaules|tgu//kbup|kettlebell
Bear crawl|Marche de l’ours|mrs|Gainage, épaules|bearcrawl|corps
Crab walk|Marche du crabe|ms|Triceps, fessiers|crabwalk|corps
Inchworm|Chenille|rm|Gainage, ischio-jambiers|inchworm|corps`,
  mob: `
Cobra stretch|Étirement du cobra|s|Abdos, dos|cobra|corps
Downward dog|Chien tête en bas|s|Ischio-jambiers, épaules|downdog|corps
Child’s pose|Posture de l’enfant|s|Dos, épaules|child|corps
Cat-cow|Chat-vache|rs|Colonne|catcow|corps
Standing forward fold|Flexion avant debout|s|Ischio-jambiers|fold|corps
Seated forward fold|Flexion avant assise|s|Ischio-jambiers, dos|seatfold|corps
Hip flexor stretch|Étirement du psoas|s|Fléchisseurs de hanche|hipflex|corps
Couch stretch|Étirement quadriceps au mur|s|Quadriceps, psoas|couch|corps
Pigeon pose|Posture du pigeon|s|Fessiers|pigeon|corps
Butterfly stretch|Étirement papillon|s|Adducteurs|butterfly|corps
Quad stretch|Étirement quadriceps debout|s|Quadriceps|quadstretch|corps
World’s greatest stretch|Fente avec rotation|rs|Hanches, dos|worldg|corps
PVC pass-through|Passage de bâton|r|Épaules|passthrough//pvc|autre
Arm circles|Cercles de bras|rs|Épaules|armcircle|corps
Foam roll back|Rouleau sur le dos|s|Dos|roll|autre
Foam roll quads|Rouleau sur les cuisses|s|Quadriceps|quadroll|autre`,
};

export const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const EXERCISES = Object.entries(RAW).flatMap(([fam, txt]) => txt.trim().split('\n').map(l => {
  const [name, fr, f, muscles, fig, gear] = l.split('|');
  return { id: slug(name), name, fr, fields: f, muscles, fig, gear, fam };
}));

/* ---------- HYROX ---------- */
export const STATIONS = ['skierg', 'sled-push', 'sled-pull', 'burpee-broad-jump', 'row', 'farmers-carry', 'sandbag-lunge', 'wall-ball'];
export const DIVISIONS = {
  'Homme Open': { push: 152, pull: 103, farm: 24, bag: 20, ball: 6 },
  'Homme Pro': { push: 202, pull: 153, farm: 32, bag: 30, ball: 9 },
  'Femme Open': { push: 102, pull: 78, farm: 16, bag: 10, ball: 4 },
  'Femme Pro': { push: 152, pull: 103, farm: 24, bag: 20, ball: 6 },
};
export function hyroxEntries(div, stations = 8) {
  const d = DIVISIONS[div] || DIVISIONS['Homme Open'];
  const st = [
    ['skierg', { m: 1000 }], ['sled-push', { m: 50, k: d.push }], ['sled-pull', { m: 50, k: d.pull }], ['burpee-broad-jump', { m: 80 }],
    ['row', { m: 1000 }], ['farmers-carry', { m: 200, k: d.farm }], ['sandbag-lunge', { m: 100, k: d.bag }], ['wall-ball', { r: 100, k: d.ball }],
  ];
  return st.slice(0, stations).flatMap(([ex, set]) => [{ ex: 'run', sets: [{ m: 1000 }] }, { ex, sets: [set] }]);
}

/* ---------- WOD connus (charges homme) ---------- */
const e = (ex, ...sets) => ({ ex, sets });
const scheme = (list, extra = {}) => list.map(r => ({ r, ...extra }));
export const BENCHMARKS = [
  { name: 'Fran', format: 'fortime', desc: '21-15-9 thrusters 43 kg et tractions', entries: [e('thruster', ...scheme([21, 15, 9], { k: 43 })), e('pull-up', ...scheme([21, 15, 9]))] },
  { name: 'Cindy', format: 'amrap', cap: 1200, desc: '20 min : 5 tractions, 10 pompes, 15 squats', entries: [e('pull-up', { r: 5 }), e('push-up', { r: 10 }), e('air-squat', { r: 15 })] },
  { name: 'Murph', format: 'fortime', desc: '1,6 km, 100 tractions, 200 pompes, 300 squats, 1,6 km', entries: [e('run', { m: 1600 }), e('pull-up', { r: 100 }), e('push-up', { r: 200 }), e('air-squat', { r: 300 }), e('run', { m: 1600 })] },
  { name: 'Helen', format: 'fortime', rounds: 3, desc: '3 tours : 400 m, 21 swings 24 kg, 12 tractions', entries: [e('run', { m: 400 }), e('american-swing', { r: 21, k: 24 }), e('pull-up', { r: 12 })] },
  { name: 'Grace', format: 'fortime', desc: '30 épaulés-jetés à 61 kg', entries: [e('clean-and-jerk', { r: 30, k: 61 })] },
  { name: 'Isabel', format: 'fortime', desc: '30 arrachés à 61 kg', entries: [e('snatch', { r: 30, k: 61 })] },
  { name: 'Karen', format: 'fortime', desc: '150 wall balls à 9 kg', entries: [e('wall-ball', { r: 150, k: 9 })] },
  { name: 'Annie', format: 'fortime', desc: '50-40-30-20-10 doubles-unders et sit-ups', entries: [e('double-under', ...scheme([50, 40, 30, 20, 10])), e('sit-up', ...scheme([50, 40, 30, 20, 10]))] },
  { name: 'Diane', format: 'fortime', desc: '21-15-9 soulevés 102 kg et pompes en équilibre', entries: [e('deadlift', ...scheme([21, 15, 9], { k: 102 })), e('handstand-push-up', ...scheme([21, 15, 9]))] },
  { name: 'Jackie', format: 'fortime', desc: '1000 m rameur, 50 thrusters 20 kg, 30 tractions', entries: [e('row', { m: 1000 }), e('thruster', { r: 50, k: 20 }), e('pull-up', { r: 30 })] },
  { name: 'Kelly', format: 'fortime', rounds: 5, desc: '5 tours : 400 m, 30 box jumps, 30 wall balls', entries: [e('run', { m: 400 }), e('box-jump', { r: 30, h: 60 }), e('wall-ball', { r: 30, k: 9 })] },
  { name: 'Nancy', format: 'fortime', rounds: 5, desc: '5 tours : 400 m, 15 overhead squats 43 kg', entries: [e('run', { m: 400 }), e('overhead-squat', { r: 15, k: 43 })] },
  { name: 'DT', format: 'fortime', rounds: 5, desc: '5 tours à 70 kg : 12 soulevés, 9 épaulés, 6 jetés', entries: [e('deadlift', { r: 12, k: 70 }), e('hang-power-clean', { r: 9, k: 70 }), e('push-jerk', { r: 6, k: 70 })] },
  { name: 'Angie', format: 'fortime', desc: '100 tractions, 100 pompes, 100 sit-ups, 100 squats', entries: [e('pull-up', { r: 100 }), e('push-up', { r: 100 }), e('sit-up', { r: 100 }), e('air-squat', { r: 100 })] },
];
