// Independent vocabulary. Keep the first 1,024 distinct entries stable for generation.
// Verification uses the submitted text, never a dictionary index.
const list = `
able above acorn across act action active add address adventure after afternoon again agent aim air
airport airship alarm album alert alien all alley almond almost aloe alone along alpha always amazing
amber amount anchor ancient and angel angle animal ankle answer ant ape apple apricot apron aqua
arc arch archway arctic area arena armor arrow art artist ash aster astronaut atlas atom attic
aunt autumn avenue avocado awake award away axle baby back bacon badge badger bag bagel bait
bake bakery balance ball ballerina ballet balloon bamboo banana band banjo bank banner bar bark barn
barrel base basic basil basket bass bat bath bathtub bay beach bead beak beam bean bear
beard beat beaver become bed bee beef beet beetle before begin bell below belt bench bend
berry best beyond bicycle big bike bill bingo birch bird birth birthday biscuit bit black blackberry
blade blank blanket block bloom blossom blouse blue blueberry boar board boat body bold bolt bone
bonnet bonus book bookcase bookshelf boot boots border born both bottle bottom bounce bow bowl bowtie
box brain brake branch brass brave bread break breeze brick bridge bright bring broccoli broken brook
broom brother brown brush bubble bucket buddy buffalo build bulb bull bunny bus bush business busy
butter butterfly button cabin cactus cake calf call calm camel camera camp can canal candle candy
canoe canvas canyon cap cape capital captain car card care carnival carpet carrot carry cart case
cash castle cat catch cause cave cedar celery center cereal chain chair chalk change charm chart
chase check cheer cheese cheetah chef cherry chess chest chick chicken child chili chimney chip chipmunk
chocolate choir cinnamon circle circus city clam class clay clean clear clever cliff climb clock close
cloud clover clown club coach coal coast coat cocoa coconut code coffee coin cold color comb
come comet common company compass complete concert cone cook cookie cool copper coral corn corner cost
costume cotton couch count country course cover cow coyote crab cracker cradle craft crane cream create
creek cricket cross crow crowd crown cube cucumber cup cupcake curl curtain curve cushion cut cycle
daffodil daily daisy dance dandelion dark dash date dawn day daybreak decide deck deep deer desert
desk dessert detail develop diamond dice different dig dinner direction dirt discover dish distance dive divide
dock dog dolphin domino donkey donut door dot double dove down dragon dragonfly draw drawer dream
dress drink drive drop drum drumstick dry duck dusk eagle early earth east easy eat echo
edge egg eight elbow elephant elf emerald end engine enjoy enough enter envelope equal eraser even
evening event every example explorer eye face fact fair fairy fall family fan far farm fast
feather feed feel fence fern festival few field figure fill film final find fine finger finish
fire first fish five flag flame flamingo flat flock floor flour flower flute fly fog follow
food foot football forest fork form fossil fountain four fox free freezer fresh friend frisbee frog
from front fruit full fun funny fur galaxy game garden gas gate gem general get giant
gift giraffe give glass glove glue goal goat goggles gold good goose grand grape grass grasshopper
gravy gray great green ground group grow guitar gym half hallway ham hammer hamster hand handle
happen happy harbor hard harp hat have hawk hazel head hear heart hedge helmet help herd
hero high hill hippo history hockey hold holiday home honey hope horn horse hospital hot hotel
hour house how hug hummingbird hundred ice idea igloo important ink insect inside interest into iron
island ivy jacket jam jar jelly jellyfish jet jewel job join joke juice jump jungle just
kangaroo keep kettle key kind king kitchen kite kitten kiwi knee know koala ladder ladybug lake
lamb lamp land language lantern large last late lava leaf learn leave left lemon less letter
library life light like lime line lion list listen little live lizard llama lobster lock log
long look lot lotus love low lucky lunch machine magic magnet mail main make mango many
map maple marble mark marsh mask match matter meadow meal mean medal meet melon middle mile
milk mind mint minute mirror miss mix model money monkey month moon more morning mountain mouse
move much muffin mushroom music must name near necklace need nest never new next nice night
noodle north note now number nut oak ocean octopus off often old olive once one onion
only open orange order other otter our out outside oven over owl own page paint paintbrush
pair palace pancake panda panther paper park parrot part party pass past pasta patch path pay
pea peach peanut pear pebble pen pencil penguin people pepper pet photo piano pick picnic picture
pie pillow pine pink pirate pizza place plan plant play plum pocket point polar pond pony
popcorn possible potato power present pretty problem pull pumpkin puppy purple push put puzzle queen question
quick quiet quilt rabbit raccoon race radio rain rainbow raspberry reach read ready real record red
remember rest ribbon right ring river road robot rock rocket roof room rope rose round rug
run safe sail salmon same sand sandwich save say scarf school sea seal second see seed
seem sentence set seven shark sheep shelf shell ship shirt shoe shorts shovel show shrimp side
sing six skate ski skirt sky sleep slide small smile snail snake snow sock soft some
song soon sound soup south space spell spider sponge spoon spring square squirrel stamp stand star
starfish start state stay step still stone stop storm story street stripe strong study such sugar
summer sun sunbeam sweet swing table take talk tall tea team tell ten tent test than
that their then there these they thing think three ticket tiger time toast today together tomato
too top town toy train treasure tree truck trunk try tunnel turn turtle two umbrella under
uniform until use very village violet wagon walk wallet walnut want warm watch water watermelon wave
way week well west whale what wheel when where which while white who wide win wind
window wing winter wolf wood word work world worm write year yellow yogurt young zebra zipper
`
export const vocabulary = [
  ...new Set(
    list
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 3),
  ),
]
export const aliases = [
  "Amber",
  "Blue",
  "Cedar",
  "Clover",
  "Coral",
  "Honey",
  "Jade",
  "Maple",
  "Misty",
  "Moss",
  "Peach",
  "River",
  "Silver",
  "Sky",
  "Sunny",
  "Willow",
].flatMap((a) =>
  [
    "Badger",
    "Bear",
    "Bunny",
    "Cat",
    "Duck",
    "Finch",
    "Fox",
    "Frog",
    "Koala",
    "Mouse",
    "Otter",
    "Owl",
    "Panda",
    "Robin",
    "Tiger",
    "Turtle",
  ].map((b) => a + " " + b),
)
export function threeWords() {
  if (vocabulary.length !== 1024) throw Error("word list")
  return Array.from(crypto.getRandomValues(new Uint16Array(3)), (v) => vocabulary[v & 1023]).join(" ")
}
