const CATEGORIES = [
  { id: "control", label: "Управление" },
  { id: "communication", label: "Связь" },
  { id: "weapons", label: "Вооружение" },
  { id: "armor", label: "Бронетехника" },
  { id: "transport", label: "Транспорт" },
  { id: "artillery", label: "Артиллерия" },
  { id: "air-defense", label: "ПВО" },
  { id: "aviation", label: "Авиация" },
  { id: "engineering", label: "Инженерная техника" }
];

const COLOR_LABELS = {
  black: "чёрный",
  red: "красный"
};

const SYMBOLS = [
  {
    id: "regiment-command-post",
    index: 1,
    category: "control",
    title: "Пункт управления (штаб) полка",
    color: "red",
    sourcePage: 1,
    target: "assets/symbols/01-regiment-command-post.png"
  },
  {
    id: "battalion-command-observation-post-static",
    index: 2,
    category: "control",
    title: "Командно-наблюдательный пункт батальона на месте",
    color: "red",
    sourcePage: 1,
    target: "assets/symbols/02-battalion-command-observation-post-static.png"
  },
  {
    id: "battalion-command-observation-post-mobile",
    index: 3,
    category: "control",
    title: "Командно-наблюдательный пункт батальона в движении",
    color: "red",
    sourcePage: 1,
    target: "assets/symbols/03-battalion-command-observation-post-mobile.png"
  },
  {
    id: "company-command-observation-post-defense",
    index: 4,
    category: "control",
    title: "Командно-наблюдательный пункт роты в обороне и в пешем порядке в наступлении",
    color: "red",
    sourcePage: 1,
    target: "assets/symbols/04-company-command-observation-post-defense.png"
  },
  {
    id: "company-command-observation-post-mobile",
    index: 5,
    category: "control",
    title: "Командно-наблюдательный пункт роты в движении на боевой машине пехоты или другой технике",
    color: "red",
    sourcePage: 1,
    target: "assets/symbols/05-company-command-observation-post-mobile.png"
  },
  {
    id: "observation-post",
    index: 6,
    category: "control",
    title: "Наблюдательный пункт (пост) с указанием принадлежности",
    color: "red",
    sourcePage: 1,
    target: "assets/symbols/06-observation-post.png"
  },
  {
    id: "designation-post",
    index: 7,
    category: "control",
    title: "Пункт (пост) обозначения",
    color: "red",
    sourcePage: 1,
    target: "assets/symbols/07-designation-post.png"
  },
  {
    id: "traffic-control-post",
    index: 8,
    category: "control",
    title: "Пост регулирования движения или регулировщик",
    color: "red",
    sourcePage: 1,
    target: "assets/symbols/08-traffic-control-post.png"
  },
  {
    id: "communication-nodes-field",
    index: 9,
    category: "communication",
    title: "Полевой (подвижный) узел связи",
    color: "black",
    sourcePage: 1,
    target: "assets/symbols/09-communication-nodes-field.png"
  },
  {
    id: "communication-nodes-fixed",
    index: 10,
    category: "communication",
    title: "Стационарный узел связи",
    color: "black",
    sourcePage: 1,
    target: "assets/symbols/10-communication-nodes-fixed.png"
  },
  {
    id: "radio-receiver",
    index: 11,
    category: "communication",
    title: "Радиоприёмник",
    color: "black",
    sourcePage: 2,
    target: "assets/symbols/11-radio-receiver.png"
  },
  {
    id: "radio-stations-mobile",
    index: 12,
    category: "communication",
    title: "Подвижная радиостанция",
    color: "black",
    sourcePage: 3,
    target: "assets/symbols/12-radio-stations-mobile.png"
  },
  {
    id: "radio-stations-portable",
    index: 13,
    category: "communication",
    title: "Переносная радиостанция",
    color: "black",
    sourcePage: 3,
    target: "assets/symbols/13-radio-stations-portable.png"
  },
  {
    id: "radio-stations-armored",
    index: 14,
    category: "communication",
    title: "Радиостанция в танке, БМП или БТР",
    color: "black",
    sourcePage: 3,
    target: "assets/symbols/14-radio-stations-armored.png"
  },
  {
    id: "reconnaissance-radar-stations-air-targets",
    index: 15,
    category: "communication",
    title: "Радиолокационная станция разведки воздушных целей",
    color: "black",
    sourcePage: 3,
    target: "assets/symbols/15-reconnaissance-radar-stations-air-targets.png"
  },
  {
    id: "reconnaissance-radar-stations-ground-targets",
    index: 16,
    category: "communication",
    title: "Радиолокационная станция разведки наземных целей",
    color: "black",
    sourcePage: 3,
    target: "assets/symbols/16-reconnaissance-radar-stations-ground-targets.png"
  },
  {
    id: "portable-radio-network",
    index: 17,
    category: "communication",
    title: "Радиосеть переносных радиостанций",
    color: "black",
    sourcePage: 3,
    target: "assets/symbols/17-portable-radio-network.png"
  },
  {
    id: "mobile-radio-direction",
    index: 18,
    category: "communication",
    title: "Радионаправление подвижных радиостанций",
    color: "black",
    sourcePage: 3,
    target: "assets/symbols/18-mobile-radio-direction.png"
  },
  {
    id: "machine-guns-manual",
    index: 19,
    category: "weapons",
    title: "Ручной пулемёт",
    color: "red",
    sourcePage: 3,
    target: "assets/symbols/19-machine-guns-manual.png"
  },
  {
    id: "machine-guns-mounted",
    index: 20,
    category: "weapons",
    title: "Ротный или станковый пулемёт",
    color: "red",
    sourcePage: 3,
    target: "assets/symbols/20-machine-guns-mounted.png"
  },
  {
    id: "machine-guns-heavy",
    index: 21,
    category: "weapons",
    title: "Крупнокалиберный пулемёт",
    color: "red",
    sourcePage: 3,
    target: "assets/symbols/21-machine-guns-heavy.png"
  },
  {
    id: "grenade-launchers-manual-antitank",
    index: 22,
    category: "weapons",
    title: "Ручной противотанковый гранатомёт",
    color: "red",
    sourcePage: 3,
    target: "assets/symbols/22-grenade-launchers-manual-antitank.png"
  },
  {
    id: "grenade-launchers-mounted-antitank",
    index: 23,
    category: "weapons",
    title: "Станковый противотанковый гранатомёт",
    color: "red",
    sourcePage: 3,
    target: "assets/symbols/23-grenade-launchers-mounted-antitank.png"
  },
  {
    id: "grenade-launchers-automatic-mounted",
    index: 24,
    category: "weapons",
    title: "Автоматический станковый гранатомёт",
    color: "red",
    sourcePage: 3,
    target: "assets/symbols/24-grenade-launchers-automatic-mounted.png"
  },
  {
    id: "antitank-missile-systems-portable",
    index: 25,
    category: "weapons",
    title: "Переносной противотанковый ракетный комплекс",
    color: "black",
    sourcePage: 3,
    target: "assets/symbols/25-antitank-missile-systems-portable.png"
  },
  {
    id: "antitank-missile-systems-self-propelled",
    index: 26,
    category: "weapons",
    title: "Противотанковый ракетный комплекс на самоходной базе",
    color: "black",
    sourcePage: 3,
    target: "assets/symbols/26-antitank-missile-systems-self-propelled.png"
  },
  {
    id: "flamethrowers-light",
    index: 27,
    category: "weapons",
    title: "Лёгкий пехотный огнемёт",
    color: "black",
    sourcePage: 4,
    target: "assets/symbols/27-flamethrowers-light.png"
  },
  {
    id: "flamethrowers-heavy",
    index: 28,
    category: "weapons",
    title: "Тяжёлый пехотный огнемёт",
    color: "black",
    sourcePage: 4,
    target: "assets/symbols/28-flamethrowers-heavy.png"
  },
  {
    id: "combat-vehicles-bmp",
    index: 29,
    category: "armor",
    title: "Боевая машина пехоты",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/29-combat-vehicles-bmp.png"
  },
  {
    id: "combat-vehicles-bmp-mine-plow",
    index: 30,
    category: "armor",
    title: "Боевая машина пехоты с минным тралом",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/30-combat-vehicles-bmp-mine-plow.png"
  },
  {
    id: "combat-vehicles-apc",
    index: 31,
    category: "armor",
    title: "Бронетранспортёр",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/31-combat-vehicles-apc.png"
  },
  {
    id: "combat-vehicles-brm",
    index: 32,
    category: "armor",
    title: "Боевая разведывательная машина",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/32-combat-vehicles-brm.png"
  },
  {
    id: "combat-vehicles-brdm",
    index: 33,
    category: "armor",
    title: "Бронированная разведывательная дозорная машина",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/33-combat-vehicles-brdm.png"
  },
  {
    id: "tanks-general",
    index: 34,
    category: "armor",
    title: "Танк",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/34-tanks-general.png"
  },
  {
    id: "tanks-amphibious",
    index: 35,
    category: "armor",
    title: "Плавающий танк",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/35-tanks-amphibious.png"
  },
  {
    id: "tanks-mine-plow",
    index: 36,
    category: "armor",
    title: "Танк с минным тралом",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/36-tanks-mine-plow.png"
  },
  {
    id: "tanks-bulldozer",
    index: 37,
    category: "armor",
    title: "Танк с навесным бульдозерным оборудованием",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/37-tanks-bulldozer.png"
  },
  {
    id: "automobiles-general",
    index: 38,
    category: "transport",
    title: "Автомобиль",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/38-automobiles-general.png"
  },
  {
    id: "automobiles-trailer",
    index: 39,
    category: "transport",
    title: "Автомобиль с прицепом",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/39-automobiles-trailer.png"
  },
  {
    id: "automobiles-ambulance",
    index: 40,
    category: "transport",
    title: "Санитарный автомобиль (колёсный транспортёр)",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/40-automobiles-ambulance.png"
  },
  {
    id: "motorcycles",
    index: 41,
    category: "transport",
    title: "Мотоцикл",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/41-motorcycles.png"
  },
  {
    id: "tractors-tank",
    index: 42,
    category: "transport",
    title: "Танковый тягач",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/42-tractors-tank.png"
  },
  {
    id: "tractors-tracked",
    index: 43,
    category: "transport",
    title: "Гусеничный тягач",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/43-tractors-tracked.png"
  },
  {
    id: "tractors-automobile",
    index: 44,
    category: "transport",
    title: "Автомобильный тягач",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/44-tractors-automobile.png"
  },
  {
    id: "tractors-road-train",
    index: 45,
    category: "transport",
    title: "Автомобильный тягач с большегрузным прицепом (автопоезд)",
    color: "red",
    sourcePage: 5,
    target: "assets/symbols/45-tractors-road-train.png"
  },
  {
    id: "antitank-guns-general",
    index: 46,
    category: "artillery",
    title: "Противотанковая пушка",
    color: "black",
    sourcePage: 5,
    target: "assets/symbols/46-antitank-guns-general.png"
  },
  {
    id: "antitank-guns-up-to-85",
    index: 47,
    category: "artillery",
    title: "Противотанковая пушка калибра до 85 мм",
    color: "black",
    sourcePage: 5,
    target: "assets/symbols/47-antitank-guns-up-to-85.png"
  },
  {
    id: "antitank-guns-up-to-100",
    index: 48,
    category: "artillery",
    title: "Противотанковая пушка калибра до 100 мм",
    color: "black",
    sourcePage: 5,
    target: "assets/symbols/48-antitank-guns-up-to-100.png"
  },
  {
    id: "antitank-guns-over-100",
    index: 49,
    category: "artillery",
    title: "Противотанковая пушка калибра более 100 мм",
    color: "black",
    sourcePage: 5,
    target: "assets/symbols/49-antitank-guns-over-100.png"
  },
  {
    id: "artillery-guns-general",
    index: 50,
    category: "artillery",
    title: "Орудие",
    color: "black",
    sourcePage: 5,
    target: "assets/symbols/50-artillery-guns-general.png"
  },
  {
    id: "artillery-guns-up-to-122",
    index: 51,
    category: "artillery",
    title: "Орудие калибра до 122 мм",
    color: "black",
    sourcePage: 5,
    target: "assets/symbols/51-artillery-guns-up-to-122.png"
  },
  {
    id: "artillery-guns-up-to-155",
    index: 52,
    category: "artillery",
    title: "Орудие калибра до 155 мм",
    color: "black",
    sourcePage: 5,
    target: "assets/symbols/52-artillery-guns-up-to-155.png"
  },
  {
    id: "artillery-guns-over-155",
    index: 53,
    category: "artillery",
    title: "Орудие калибра более 155 мм",
    color: "black",
    sourcePage: 5,
    target: "assets/symbols/53-artillery-guns-over-155.png"
  },
  {
    id: "artillery-guns-nuclear",
    index: 54,
    category: "artillery",
    title: "Орудие, применяющее ядерные боеприпасы",
    color: "black",
    sourcePage: 5,
    target: "assets/symbols/54-artillery-guns-nuclear.png"
  },
  {
    id: "self-propelled-gun",
    index: 55,
    category: "artillery",
    title: "Самоходное орудие",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/55-self-propelled-gun.png"
  },
  {
    id: "multiple-rocket-launchers-general",
    index: 56,
    category: "artillery",
    title: "Боевая машина реактивной артиллерии",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/56-multiple-rocket-launchers-general.png"
  },
  {
    id: "multiple-rocket-launchers-medium",
    index: 57,
    category: "artillery",
    title: "Боевая машина реактивной артиллерии среднего калибра",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/57-multiple-rocket-launchers-medium.png"
  },
  {
    id: "multiple-rocket-launchers-heavy",
    index: 58,
    category: "artillery",
    title: "Боевая машина реактивной артиллерии крупного калибра",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/58-multiple-rocket-launchers-heavy.png"
  },
  {
    id: "mortars-general",
    index: 59,
    category: "artillery",
    title: "Миномёт",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/59-mortars-general.png"
  },
  {
    id: "mortars-small-medium",
    index: 60,
    category: "artillery",
    title: "Миномёт малого или среднего калибра",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/60-mortars-small-medium.png"
  },
  {
    id: "mortars-large",
    index: 61,
    category: "artillery",
    title: "Миномёт крупного калибра (более 120 мм)",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/61-mortars-large.png"
  },
  {
    id: "self-propelled-mortar",
    index: 62,
    category: "artillery",
    title: "Самоходный миномёт",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/62-self-propelled-mortar.png"
  },
  {
    id: "antiaircraft-machine-gun",
    index: 63,
    category: "air-defense",
    title: "Зенитная пулемётная установка",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/63-antiaircraft-machine-gun.png"
  },
  {
    id: "antiaircraft-guns-general",
    index: 64,
    category: "air-defense",
    title: "Зенитное орудие",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/64-antiaircraft-guns-general.png"
  },
  {
    id: "antiaircraft-guns-small",
    index: 65,
    category: "air-defense",
    title: "Зенитное орудие малого калибра",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/65-antiaircraft-guns-small.png"
  },
  {
    id: "antiaircraft-guns-medium",
    index: 66,
    category: "air-defense",
    title: "Зенитное орудие среднего калибра",
    color: "black",
    sourcePage: 6,
    target: "assets/symbols/66-antiaircraft-guns-medium.png"
  },
  {
    id: "self-propelled-antiaircraft-systems-general",
    index: 67,
    category: "air-defense",
    title: "Зенитная самоходная установка",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/67-self-propelled-antiaircraft-systems-general.png"
  },
  {
    id: "self-propelled-antiaircraft-systems-radar",
    index: 68,
    category: "air-defense",
    title: "Зенитная самоходная установка с радиолокационным комплексом",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/68-self-propelled-antiaircraft-systems-radar.png"
  },
  {
    id: "antiaircraft-gun-missile-system",
    index: 69,
    category: "air-defense",
    title: "Зенитный пушечно-ракетный комплекс (установка)",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/69-antiaircraft-gun-missile-system.png"
  },
  {
    id: "short-range-antiaircraft-combat-vehicle",
    index: 70,
    category: "air-defense",
    title: "Боевая машина зенитного ракетного комплекса ближнего действия",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/70-short-range-antiaircraft-combat-vehicle.png"
  },
  {
    id: "antiaircraft-missile-systems-general",
    index: 71,
    category: "air-defense",
    title: "Зенитный ракетный комплекс",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/71-antiaircraft-missile-systems-general.png"
  },
  {
    id: "antiaircraft-missile-systems-short-range",
    index: 72,
    category: "air-defense",
    title: "Зенитный ракетный комплекс ближнего действия",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/72-antiaircraft-missile-systems-short-range.png"
  },
  {
    id: "antiaircraft-missile-systems-low-range",
    index: 73,
    category: "air-defense",
    title: "Зенитный ракетный комплекс малой дальности",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/73-antiaircraft-missile-systems-low-range.png"
  },
  {
    id: "antiaircraft-missile-systems-medium-range",
    index: 74,
    category: "air-defense",
    title: "Зенитный ракетный комплекс средней дальности",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/74-antiaircraft-missile-systems-medium-range.png"
  },
  {
    id: "helicopters-general",
    index: 75,
    category: "aviation",
    title: "Вертолёт",
    color: "red",
    sourcePage: 7,
    target: "assets/symbols/75-helicopters-general.png"
  },
  {
    id: "helicopters-combat",
    index: 76,
    category: "aviation",
    title: "Боевой вертолёт",
    color: "red",
    sourcePage: 7,
    target: "assets/symbols/76-helicopters-combat.png"
  },
  {
    id: "helicopters-transport",
    index: 77,
    category: "aviation",
    title: "Транспортный вертолёт",
    color: "red",
    sourcePage: 7,
    target: "assets/symbols/77-helicopters-transport.png"
  },
  {
    id: "tank-bridge-layer",
    index: 78,
    category: "engineering",
    title: "Танковый мостоукладчик",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/78-tank-bridge-layer.png"
  },
  {
    id: "tracked-amphibious-carrier",
    index: 79,
    category: "engineering",
    title: "Гусеничный плавающий транспортёр",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/79-tracked-amphibious-carrier.png"
  },
  {
    id: "self-propelled-tracked-ferry",
    index: 80,
    category: "engineering",
    title: "Гусеничный самоходный паром",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/80-self-propelled-tracked-ferry.png"
  },
  {
    id: "pontoon-bridge-park",
    index: 81,
    category: "engineering",
    title: "Понтонный парк",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/81-pontoon-bridge-park.png"
  },
  {
    id: "wheeled-engineering-vehicles",
    index: 82,
    category: "engineering",
    title: "Инженерная техника на колёсной базе",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/82-wheeled-engineering-vehicles.png"
  },
  {
    id: "tracked-engineering-vehicles",
    index: 83,
    category: "engineering",
    title: "Инженерная техника на гусеничной базе",
    color: "black",
    sourcePage: 7,
    target: "assets/symbols/83-tracked-engineering-vehicles.png"
  }
];
