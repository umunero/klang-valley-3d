// What the garage tells about each real car, so that somebody can say whether it is right. It comes from the notes in docs/handover/: change both together.
//
//   size     length, width, height and from axle to axle of the real car, in metres
//   from     the pages that say so
//   made     what the shape was measured on: 'photos', 'drawing' or 'picture', with the number of the drawing at Getoutlines
//   guess    where to look first, and from which place, see PLACES in places.js
//   meant    what is no mistake
//   real     what the web says about the real car: [what, what it says, [name of the page, its address], ...]. found: on which day
//   colors   the names of the colours, in the order of the model. more: colours that only this page has, [name, colour]. first: the one it starts with
//   like     the page with photos of the one car that it follows
//   photos   files on Wikimedia Commons: they are only linked. all: the category with the others

import { BONE } from '../src/life/carparts.js';
import { MODELS } from '../src/life/carshapes.js';

export const CARS = {
  saga: {
    maker: 'Proton', name: 'Saga', kind: 'Saloon with 4 doors, the 1.5S of 1990',
    size: [4.28, 1.635, 1.36, 2.38], tyres: '175/70 R13, as wide as on the photos',
    from: [['auto-data.net, which says 1.655 m for the width', 'https://www.auto-data.net/en/proton-saga-i-1.5-i-90hp-8238'], ['Wikipedia, which says 4.311 m for the length', 'https://en.wikipedia.org/wiki/Proton_Saga_(first_generation)']],
    found: '31 December 2026',
    real: [
      ['Engine', '4G15 “Megavalve”: 1.5 litres (1,468 cc), 4 cylinders, 12 valves, a carburettor', ['paultan.org', 'https://paultan.org/2023/06/28/1990-proton-saga-1-5s-by-dream-street-restoration-a-year-and-a-half-long-project-for-the-og-national-car/'], ['workshop manual of the 4G1 engines', 'https://www.manualslib.com/manual/598866/Mitsubishi-4g1-Series.html']],
      ['Power', '90 horsepower at 6,000 turns a minute, 87 in a British list. The older engine with 8 valves had 75', ['Parkers', 'https://www.parkers.co.uk/proton/mpi/hatchback-1989/15-gl-emerald-5d/specs/'], ['Wikipedia', 'https://en.wikipedia.org/wiki/Proton_Saga_(first_generation)'], ['Automobile Catalog', 'https://www.automobile-catalog.com/car/1990/2878520/proton_1_5_saloon.html']],
      ['Pull', '126 Nm at 3,000 turns a minute', ['auto-data.net', 'https://www.auto-data.net/en/proton-saga-i-1.5-i-90hp-8238']],
      ['Top speed', '166 km/h. With the older engine 156', ['auto-data.net', 'https://www.auto-data.net/en/proton-saga-i-1.5-i-90hp-8238'], ['Automobile Catalog', 'https://www.automobile-catalog.com/car/1990/2878520/proton_1_5_saloon.html']],
      ['0 to 100 km/h', 'about 13 seconds with the older engine. For this one no list says it', ['Automobile Catalog', 'https://www.automobile-catalog.com/car/1990/2878520/proton_1_5_saloon.html']],
      ['Gearbox', '5 gears by hand: 3.363, 1.947, 1.285, 0.939 and 0.777, back 3.083', ['Mycarforum', 'https://www.mycarforum.com/forums/topic/713746-proton-technical-information/']],
      ['Weight', '925 to 980 kg, each list says something else', ['Automobile Catalog', 'https://www.automobile-catalog.com/car/1990/2878520/proton_1_5_saloon.html']],
      ['Petrol tank', '45 litres', ['auto-data.net', 'https://www.auto-data.net/en/proton-saga-i-1.5-i-90hp-8238']],
      ['New in 1990', 'From 12 August: the engine with 12 valves, another grille, a black strip all around the bumpers, and full wheel covers for the 1.5S', ['Carlist', 'https://www.carlist.my/news/evolution-of-the-proton-saga-the-35-year-old-journey-79610/79610/'], ['Wikipedia', 'https://en.wikipedia.org/wiki/Proton_Saga_(first_generation)']],
      ['Not as it left the factory', 'The car of the photos has doors of the later Saga LMST, a new bonnet, boot lid and roof, mirrors of a Mitsubishi Lancer Fiore, belts on the rear bench, and steering with hydraulic help', ['paultan.org', 'https://paultan.org/2023/06/28/1990-proton-saga-1-5s-by-dream-street-restoration-a-year-and-a-half-long-project-for-the-og-national-car/']],
    ],
    made: ['photos'],
    like: ['The restored car that it follows', 'https://paultan.org/2023/06/28/1990-proton-saga-1-5s-by-dream-street-restoration-a-year-and-a-half-long-project-for-the-og-national-car/'],
    guess: [
      ['The boot: the wall behind the seats, and what lies below the mat', 'boot'], ['The black felt in the boot and the mats in its lid: on the photos they are there, but maybe the workshop put them in', 'boot'],
      ['The front seats: the lower end of their backs', 'cabin'], ['The door mirrors: how strongly their glass is bent', 'mirror'], ['The rubber around the doors: along the roof, and in front of the rear door', 'reardoor'], ['The cranks of the rear windows: how often and which way they turn', 'cabin'], ['The small fields and ribs in the head lamps', 'lamps'],
      ['The driver is made up: nobody of the photos', 'cabin'], ['The brakes behind the wheels, and the bottom of the car: no photo shows it from below, two show a little of its rear end', 'wheel'], ['The pistons, the camshaft and the clutch, seen when the engine is taken apart', 'engine'],
      ['The gears: their ratios are known, but not for sure the last pair of wheels behind them. With the other one each gear would be 7 % slower', 'dials'], ['What holds the pedals above, the shaft of the steering wheel, and the left side of its cover', 'pedals'], ['The cap of the petrol tank and the bowl around it', 'flap'],
    ],
    meant: [
      'This is the car of 1990. The Saga that drives in the city is the one of 1985, and it stays simple.',
      'The black roof lining, the belts on the rear bench and the painted mirrors are not from the factory: the workshop put them in. They are here because one can compare them with the photos.',
      'Left out: all names and signs, also on the mats and on the steering wheel, the radio in the glove box, and the third brake lamp.',
      'The front windows are electric, their switches are between the seats. The rear ones have a crank.',
      'The instruments, the gear stick, the hand brake, the pedals and the levers at the wheel work. The lever for indicators and head lights is on the right, the one for the wipers on the left.',
      'It stands 4 cm lower than the books say, with its nose a little down: so it stands on the photos.',
      'Only this Saga is built, not the hatchback and not the Iswara.',
    ],
    colors: ['White', 'Blue', 'Bronze', 'Blue-green'], more: [['Grey, like the car on the photos', 0x706a68]], first: 4,
    photos: [['Photo 1', 'Proton Saga Sedan in Malaysia (4).jpg'], ['Photo 2', 'Proton Saga Sedan in Malaysia (7).jpg'], ['Photo 3', 'Proton Saga 1985.jpg']],
  },
  wira: {
    maker: 'Proton', name: 'Wira', kind: 'Saloon with 4 doors, the 1.6 XLi of 1993',
    size: [4.36, 1.69, 1.385, 2.5], tyres: '185/60 R14, not sure',
    from: [['CarsGuide', 'https://www.carsguide.com.au/proton/wira/car-dimensions/1995'], ['Carsales', 'https://www.carsales.com.au/research/proton/wira/1996/xli/']],
    made: ['photos'],
    guess: [['The fine lines in the red lamps are left out', 'tail'], ['The groove along the bumpers is left out', 'bumper']],
    meant: ['Only this Wira is built, not the Aeroback and not the later ones.'],
    colors: ['Black', 'Silver', 'Blue', 'Dark blue'], first: 2,
    photos: [['Front', 'Proton Wira (saloon) (first generation) (front), Kuala Lumpur.jpg'], ['Back', 'Proton Wira (saloon) (first generation) (rear), Kuala Lumpur.jpg']], all: 'Proton Wira',
  },
  waja: {
    maker: 'Proton', name: 'Waja', kind: 'Saloon with 4 doors, the later form with the V in the grille',
    size: [4.465, 1.74, 1.42, 2.6], tyres: '195/55 R15',
    from: [['CarsGuide', 'https://www.carsguide.com.au/proton/waja/car-dimensions/2001']],
    made: ['drawing', 12027],
    guess: [['How round the front, the back and the sides are', 'top'], ['The spokes of the wheels', 'wheel'], ['The round reflectors in the head lamps', 'lamps'], ['Which part of the tail lamp is amber, white or red', 'tail'], ['The V ends at the bonnet. In the drawing its folds run on over the bonnet', 'nose'], ['What is black: the grille and the opening below the plate', 'nose'], ['The two bars in the opening below the plate, and that the indicator and the fog lamp sit in one hollow', 'bumper'], ['The frame around the rear number plate is left out', 'tailgate']],
    meant: ['Only the later Waja is built, not the first form of 2000.'],
    colors: ['Silver', 'Black', 'Red', 'Blue', 'Beige', 'White'], first: 0,
    photos: [['2009, photo 1', '2009 Proton Waja CPS 1.6 Premium in Petaling Jaya, Malaysia (01).jpg'], ['2009, photo 2', '2009 Proton Waja CPS 1.6 Premium in Petaling Jaya, Malaysia (02).jpg']], all: 'Proton Waja',
  },
  arena: {
    maker: 'Proton', name: 'Arena', kind: 'Pick-up with 2 doors, 2002 to 2009, sold as Jumbuck in Australia',
    size: [4.455, 1.69, 1.42, 2.6], tyres: '185/60 R15',
    from: [['Wikipedia', 'https://en.wikipedia.org/wiki/Proton_Arena']],
    made: ['drawing', 1933],
    guess: [['The bed: the boxes over the wheels, the ribs and the colour. It is about 10 cm shorter than the real one', 'bed'], ['Which of the four round tail lamps is amber, red or clear', 'tail'], ['Where the front indicator sits', 'lamps'], ['The two bars in the opening of the front bumper', 'bumper'], ['The flap for the petrol is on the right', 'flap'], ['Where the number plates are, and the exhaust', 'tailgate'], ['The rear window of the cabin', 'cabin'], ['Left out: the wide flares over the rear wheels, and the line below the edge of the bed', 'rearwheel'], ['Left out: the folds on the bonnet', 'nose']],
    meant: ['No spare wheel and no cover for the bed: they are not built.'],
    colors: ['White', 'Silver', 'Red', 'Blue', 'Black'], first: 0,
    photos: [['Arena', 'Proton Arena, Serdang.jpg'], ['Jumbuck, front', '2005 Proton Jumpbuck GLS 1.5 Front.jpg'], ['Jumbuck, back', '2005 Proton Jumpbuck GLS 1.5 Rear.jpg']], all: 'Proton Jumbuck',
  },
  gen2: {
    maker: 'Proton', name: 'Gen-2', kind: 'Hatchback with 5 doors, its first form from 2004 on',
    size: [4.31, 1.725, 1.435, 2.6], tyres: '195/55 R15',
    from: [['CarsGuide', 'https://www.carsguide.com.au/proton/gen2/car-dimensions/2005']],
    made: ['drawing', 12026, 28480],
    guess: [['The whole back: no drawing shows it. The plate, the badge, the inside of the lamps and the dark strip', 'back'], ['Where the indicators and the reversing lamps are', 'tail'], ['The five spokes of the wheels', 'wheel'], ['The thin upright in the rear windows', 'reardoor'], ['Left out: two lines along the doors', 'side'], ['What is black: the grille, the opening below the plate, the slits below the fog lamps', 'nose'], ['The bar in the opening below the plate', 'bumper'], ['The flap for the petrol', 'flap']],
    meant: ['Only this Gen-2 is built, without the rear spoiler, and not the later front.'],
    colors: ['Silver', 'Black', 'Red', 'Blue', 'Grey', 'White'], first: 0,
    photos: [['Front', 'Proton Gen.2 (front), Serdang.jpg'], ['Back', 'Proton Gen.2 (rear), Serdang.jpg']], all: 'Proton GEN•2',
  },
  savvy: {
    maker: 'Proton', name: 'Savvy', kind: 'Hatchback with 5 doors, 2005 to 2006, with the V in the grille',
    size: [3.71, 1.643, 1.48, 2.395], tyres: '165/60 R14',
    from: [['Wikipedia', 'https://en.wikipedia.org/wiki/Proton_Savvy']],
    made: ['drawing', 12029],
    guess: [['How round the corners are', 'top'], ['The five spokes of the wheels', 'wheel'], ['Where the indicators and the reversing lamps are', 'tail'], ['The line between the front bumper and the wing', 'lamps'], ['The place of the front number plate', 'nose'], ['What is black: the grille, the opening below, the hollows at the back', 'nose'], ['The bar in the opening below the plate', 'bumper'], ['How far in front the mirrors stand', 'mirror'], ['The slim pillar between the windows has the colour of the car. The drawing has only a line there', 'side']],
    meant: ['Only the first Savvy is built, not the front of 2007.'],
    colors: ['Silver', 'White', 'Orange', 'Black', 'Blue', 'Red'], first: 0,
    photos: [['Front', 'Proton Savvy (first generation) (front), Serdang.jpg'], ['Back', 'Proton Savvy (first generation) (rear), Serdang.jpg']], all: 'Proton Savvy',
  },
  neo: {
    maker: 'Proton', name: 'Satria Neo', kind: 'Hatchback with 3 doors, its first form from 2006 on',
    size: [3.905, 1.71, 1.42, 2.44], tyres: '195/50 R16',
    from: [['encycarpedia.com', 'https://www.encycarpedia.com/proton/06-satria-neo-1-3-hatch'], ['paultan.org, for the tyres', 'https://paultan.org/2006/06/16/proton-satria-neo-13-and-16-in-depth/']],
    made: ['drawing', 12028],
    guess: [['The nose and the tail: the drawing is 23 cm too short, so both were stretched', 'side'], ['The two round lamps in each head lamp, and the indicator', 'lamps'], ['The round lamps inside the tail lamps', 'tail'], ['The ten straight spokes. The real ones look like a turbine', 'wheel'], ['The flap for the petrol is on the left', 'flap'], ['The lower side of the spoiler', 'spoiler'], ['The two bars in the opening of the front bumper, and the dark hollow below each fog lamp', 'bumper'], ['Left out: flares around the wheels, two folds on the bonnet, the V around the badge', 'nose']],
    meant: ['Only the first Satria Neo is built, not the CPS and not the R3.'],
    colors: ['Red', 'Orange', 'Silver', 'White', 'Blue', 'Black'], first: 0,
    photos: [['Front', 'Proton Satria Neo, Kuala Lumpur.jpg'], ['Back', 'Proton Satria Neo (rear), Kuala Lumpur.jpg']], all: 'Proton Satria Neo',
  },
  inspira: {
    maker: 'Proton', name: 'Inspira', kind: 'Saloon with 4 doors, 2010 to 2015',
    size: [4.57, 1.76, 1.49, 2.635], tyres: '205/60 R16, a guess',
    from: [['paultan.org', 'https://paultan.org/research/proton/inspira/mk1-/2.0-premium-2014/'], ['Wikipedia', 'https://en.wikipedia.org/wiki/Proton_Inspira']],
    made: ['picture', 17549],
    guess: [['How round the front and the back are', 'top'], ['Which part of the tail lamp is amber', 'tail'], ['The line between the rear bumper and the wing', 'tail'], ['The indicator on the front wing is amber. On the real car it is clear', 'arch'], ['The bars in the lower openings: two in the middle and two at each side', 'bumper'], ['Left out: folds of the front bumper', 'bumper'], ['Left out: the broad flares around the wheels and the skirts below the doors', 'side']],
    meant: ['It has no aerial and no name on the boot.', 'Only the Inspira without the big wing on the boot is built.'],
    colors: ['Silver', 'Red', 'White', 'Black', 'Brown', 'Grey'], first: 0,
    photos: [['Front', 'Proton Inspira (front) in Damansara, Malaysia.JPG'], ['Back', 'Proton Inspira (rear) in Damansara, Malaysia.JPG']], all: 'Proton Inspira',
  },
  kancil: {
    maker: 'Perodua', name: 'Kancil', kind: 'Hatchback with 5 doors, 1994 to 1997',
    size: [3.365, 1.405, 1.415, 2.28], tyres: '155/70 R12',
    from: [['a list of Perodua from 2009, for a later Kancil. Other pages differ by 1 to 3 cm', 'http://allcarcentral.com/Perodua-pdf/Perodua_Kancil_2009.pdf']],
    made: ['photos'],
    guess: [['The slot between the head lamps has three slats. The real ones are finer', 'nose'], ['The nuts on the wheel caps are left out', 'wheel']],
    meant: ['Only the first Kancil is built, not the later ones with other lamps.'],
    colors: ['Kristal White', 'Kilauan Silver', 'Bunga Raya Red', 'Blue Mica', 'Classic Blue', 'Light blue, seen on a photo', 'Violet Purple'], first: 2,
    photos: [['Front', 'Perodua Kancil (first generation) (front), Kuala Lumpur.jpg'], ['Side', 'Perodua Kancil in Penang, Malaysia (1).jpg'], ['Back', 'Perodua Kancil GX 660 (pre-facelift) (1).jpg']], all: 'Perodua Kancil',
  },
  rusa: {
    maker: 'Perodua', name: 'Rusa', kind: 'Van with sliding doors, 1996 to 2007',
    size: [3.88, 1.56, 1.845, 2.08], tyres: '185/70 R14, as on the GX',
    from: [['Wikipedia', 'https://en.wikipedia.org/wiki/Perodua_Rusa']],
    made: ['drawing', 4060],
    guess: [['Where the indicators are, and the clear part of the tail lamps', 'tail'], ['The small lid in front and what is below it', 'engine'], ['The three bars in the opening of the front bumper', 'bumper'], ['The flap for the petrol is on the right', 'flap'], ['What is black: the strip on the doors, the rail of the sliding door, the spoiler', 'side'], ['The wheels', 'wheel'], ['The handle of the sliding door lies flat. In the drawing it stands upright', 'reardoor'], ['The lower corners of the tailgate are not round', 'back'], ['Left out: two fine lines low on the doors', 'side']],
    meant: ['It has two rows of seats, as the EX. The GX has three.'],
    colors: ['White', 'Silver', 'Green', 'Red', 'Gold'], first: 0,
    photos: [['2007, photo 1', '2007 Perodua Rusa (S92) 1.6 GX 5-door window van (01) (33832331690).jpg'], ['2007, photo 2', '2007 Perodua Rusa (S92) 1.6 GX 5-door window van (02) (33374444304).jpg']], all: 'Perodua Rusa',
  },
  kenari: {
    maker: 'Perodua', name: 'Kenari', kind: 'Tall car with 5 doors, the form of 2003 and later',
    size: [3.46, 1.475, 1.66, 2.36], tyres: '165/55 R14, a guess',
    from: [['auto-data.net', 'https://www.auto-data.net/en/perodua-kenari-1.0i-12v-56hp-5094'], ['Wikipedia, which says 1.50 m for the width', 'https://en.wikipedia.org/wiki/Perodua_Kenari']],
    made: ['drawing', 4058],
    guess: [['Each head lamp is one piece with straight edges, the real one follows its two round lamps', 'lamps'], ['Which part of the tail lamp is amber or clear', 'tail'], ['The red lamps in the rear bumper', 'tailgate'], ['The front indicators in the hollows of the bumper, and the two bars in the opening between them', 'bumper'], ['The six spokes of the wheels', 'wheel'], ['What is black: the bands on the bumpers, the strips on the doors, the grille', 'corner'], ['The spoiler stays on the roof when the tailgate opens, and is black below', 'boot'], ['How round the body is', 'top']],
    meant: ['The tailgate opens to the side, as on the real one.', 'The small window behind the rear door is dark.', 'Only this Kenari is built, not the first form of 2000 to 2003.'],
    colors: ['Silver', 'Mistik Red', 'Gold', 'White', 'Blue', 'Black'], first: 0,
    photos: [['Photo 1', 'Perodua Kenari EZ (facelift) (1) in Malaysia.jpg'], ['Photo 2', 'Perodua Kenari EZ (facelift) (2) in Malaysia.jpg']], all: 'Perodua Kenari',
  },
  myvi: {
    maker: 'Perodua', name: 'Myvi', kind: 'Hatchback with 5 doors, the 1.3 of 2005 with spoiler, fog lamps and alloy wheels',
    size: [3.72, 1.665, 1.55, 2.44], tyres: '175/65 R14',
    from: [['the data sheet of Perodua, May 2005', 'https://paultan.org/2005/05/26/perodua-myvi-technical-datasheet/']],
    made: ['photos'],
    guess: [['How thick the bar in the slim grille is', 'nose'], ['The lip along the lower edge: how far it stands out', 'bumper'], ['The ring of the badge', 'nose'], ['The fog lamps shine together with the head lamps', 'bumper']],
    meant: ['Only the first Myvi is built, not the later ones.'],
    colors: ['Red', 'Silver', 'Black', 'Orange', 'Gold'], first: 0,
    photos: [['Front', '2006 Perodua MyVi EZi front.jpg'], ['Back', '2006 Perodua MyVi EZi rear.jpg']], all: 'Perodua Myvi (first generation)',
  },
  viva: {
    maker: 'Perodua', name: 'Viva', kind: 'Hatchback with 5 doors, as sold in 2007',
    size: [3.575, 1.475, 1.53, 2.39], tyres: '165/55 R14, a guess',
    from: [['Wikipedia', 'https://en.wikipedia.org/wiki/Perodua_Viva'], ['auto-data.net', 'https://auto-data.net/en/perodua-viva-1.0l-r4-16v-61hp-29']],
    made: ['drawing', 12024],
    guess: [['How round the corners are', 'top'], ['The seven spokes of the wheels', 'wheel'], ['Where the indicators and the reversing lamp are', 'tail'], ['What is black: the grille, the hollows in the front bumper, the hollow of the rear plate', 'nose'], ['The bar in the lower opening has the colour of the car', 'bumper'], ['The pillar between the doors has the colour of the car', 'side'], ['The flap for the petrol: its place and size', 'flap'], ['How far in front the mirrors stand', 'mirror'], ['Two fine lines along the doors are left out', 'side']],
    meant: ['Only the first Viva is built, not the Elite and not the later front.'],
    colors: ['Ivory White', 'Glittering Silver', 'Passion Red', 'Pearl Jade', 'Tropical Green', 'Ebony Black', 'Sapphire Blue'], first: 0,
    photos: [['Front', 'Perodua Viva (first generation) (front), Kuala Lumpur.jpg'], ['Back', 'Perodua Viva (first generation) (rear), Kuala Lumpur.jpg']], all: 'Perodua Viva',
  },
  axia: {
    maker: 'Perodua', name: 'Axia', kind: 'Hatchback with 5 doors, the Standard G of 2014 with alloy wheels',
    size: [3.64, 1.62, 1.51, 2.455], tyres: '175/65 R14',
    from: [['paultan.org at the launch', 'https://paultan.org/2014/09/15/perodua-axia-launched/'], ['paultan.org, data page', 'https://paultan.org/research/perodua/axia/mk1/advance-1.0-at-2014/']],
    made: ['drawing', 27864],
    guess: [['How round the corners are', 'top'], ['The grille has three bars. The real one has more and thinner ones', 'nose'], ['Where the indicators are', 'lamps'], ['The lower half of the clear field in the tail lamp is the reversing lamp', 'tail'], ['What is black: the grille, the hollows in the front bumper, the corner under the mirror', 'bumper'], ['The bars in the lower openings: two in the middle and two at each side', 'bumper'], ['The hollow for the rear plate is only a dark line', 'tailgate']],
    meant: ['The lock on the tailgate is left out.', 'Only the Standard G is built, not the SE, the Advance or the Axia of 2023.'],
    colors: ['Ivory White', 'Glittering Silver', 'Midnight Blue', 'Ebony Black', 'Cherry Blossom', 'Lemongrass Green'], first: 0,
    photos: [['Front', '2014 Perodua Axia G front.jpg'], ['Back', '2014 Perodua Axia G rear.jpg']], all: 'Perodua Axia (2014)',
  },
  bezza: {
    maker: 'Perodua', name: 'Bezza', kind: 'Saloon with 4 doors, the 1.3 of 2016 to 2019 with fog lamps and alloy wheels',
    size: [4.17, 1.62, 1.525, 2.455], tyres: '175/65 R14',
    from: [['Wikipedia', 'https://en.wikipedia.org/wiki/Perodua_Bezza'], ['paultan.org, a later car with the same body', 'https://paultan.org/research/perodua/bezza/d42l/1.3-x-2026/']],
    made: ['drawing', 27865],
    guess: [['How round the corners are', 'top'], ['The indicators in the front lamps, and the bright bowls behind the glass', 'lamps'], ['The indicators in the tail lamps', 'tail'], ['The hub and the bolts of the wheels are simpler', 'wheel'], ['The fin on the roof is black', 'fin'], ['Which of the bars in front are bright and which are black', 'nose'], ['The bars in the lower openings: two in the middle and two at each side', 'bumper'], ['The fog lamps shine together with the head lamps', 'bumper']],
    meant: ['Only the Bezza of 2016 to 2019 is built. The one of 2020 has another front.'],
    colors: ['White', 'Silver', 'Grey', 'Blue', 'Red'], first: 0,
    photos: [['Front', 'PERODUA Bezza 1.3 X Premium front quartz view (Ocean Blue Metallic).jpg'], ['Side', 'PERODUA Bezza 1.3 X Premium front side view (Ocean Blue Metallic).jpg'], ['Back', 'PERODUA Bezza 1.3 X Premium rear quartz view (Ocean Blue Metallic).jpg']], all: 'Perodua Bezza (2016)',
  },
};

// What holds for all cars but those named behind it: the engine of the Rusa is under its seats, the Arena has a bed, and the Saga has an engine, a boot and an inside of its own.
export const ALWAYS = {
  guess: [['The shades of the colours are by eye', 'corner'], ['The inside and the linings of the doors are made by eye', 'inside', 'saga'], ['The engine is the same simple one in all cars but the Saga', 'engine', 'rusa', 'saga'], ['What is in the boot is the same in all cars but the Saga', 'boot', 'arena', 'saga'], ['How deep the openings in front are, and that one sees the radiator behind the bars, no mesh', 'bumper']],
  meant: ['No names and no logos of the makers: they are left out on purpose. The badges are plain.'],
};
export const guesses = (id) => [...CARS[id].guess, ...ALWAYS.guess.filter(([, , ...not]) => !not.includes(id))];
// All colours of a car on this page: [name, colour]
export const paints = (id) => [...CARS[id].colors.map((name, i) => [name, MODELS[id].colors[i][0]]), ...(CARS[id].more ?? [])];
export const MADE = {
  photos: 'Measured on photos of real cars.',
  drawing: 'Measured on a drawing, never compared with a photo.',
  picture: 'Measured on one advertising picture, never compared with other photos.',
};

// Length, width, height and from axle to axle of a finished shape from movingShape(), without mirrors, wipers, aerial and the rod under the bonnet.
export function sizeOf({ solid: { pos, info, more }, joints }) {
  let back = 9, front = -9, wide = 0, high = 0;
  for (let i = 0, n = pos.length / 3; i < n; i++) {
    const bone = Math.round(more[i * 4 + 3]), x = pos[i * 3], y = pos[i * 3 + 1];
    if (bone >= BONE.prop || (bone >= BONE.wiper && bone < BONE.flap)) continue;
    back = Math.min(back, x);
    front = Math.max(front, x);
    wide = Math.max(wide, Math.abs(pos[i * 3 + 2]));
    if (info[i * 4 + 3] > 200) high = Math.max(high, y); // only what has the colour of the car: an aerial has not
  }
  return [front - back, wide * 2, high, joints.axles[0] - joints.axles[1]];
}

const COMMONS = 'https://commons.wikimedia.org/wiki/', wiki = (name) => COMMONS + encodeURIComponent(name.replaceAll(' ', '_')).replaceAll('%3A', ':');
export const photoLink = (file) => wiki(`File:${file}`);
export const allPhotos = ({ all, maker, name }) => (all ? wiki(`Category:${all}`) : `https://commons.wikimedia.org/w/index.php?ns6=1&search=${encodeURIComponent(`${maker} ${name} sedan`)}`);
export const drawingLink = (number) => `https://getoutlines.com/blueprints/${number}`;
