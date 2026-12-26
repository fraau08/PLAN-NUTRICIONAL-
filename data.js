/* ============================================================
   DATOS DE LOS PLANES
   Álvaro: PDF "Plan nutricional 1800 sin postres".
   Magdalena: PDF "Plan de comidas y cenas · 3 semanas", con las tandas de Álvaro.
   Pesos en crudo, salvo arroz congelado tal como se vende, atún y garbanzos escurridos.
   Valores energéticos = estimaciones de cada plan.
   ============================================================ */
let FIJO = {
  cafe:     {tit:"Café", hora:"10:30",        nombre:"Café con 200 ml de leche", kcal:94,  prot:6},
  merienda: {tit:"Merienda", hora:"16:30-17:00",  nombre:"4 tortitas de arroz + 60 g de lomo embuchado", kcal:261, prot:22,
             nota:"Tortitas de ~7 g cada una, leche semidesnatada y lomo de 250 kcal/100 g. Café + merienda ≈ 355 kcal y ~28 g de proteína. El lomo embuchado es carne procesada y aporta sal: conviene alternarlo con pollo u otra proteína poco procesada."}
};
const INICIO_DEFECTO = "2026-12-07";   // lunes 7 de diciembre de 2026
let OBJETIVO = {kcal:1800, protMin:130, protMax:160, pesoIni:81, pesoObj:70, altura:164};

let SEMANAS = [
  { n:1, lotes:{
    dom:{ cocina:"Domingo", dias:"lunes, martes y miércoles", totalKcal:1849, totalProt:155,
      comida:{nombre:"Arroz con pollo teriyaki", kcal:698, prot:64,
        ing:[["Pollo",250],["Arroz congelado",150],["Pimiento y cebolla",200],["Teriyaki",20],["Aceite de oliva",10]],
        prep:"Saltea el pollo en dados con aceite 8-12 min. Añade las verduras y cocina 5-7 min. Incorpora la salsa y el arroz preparado según el envase."},
      cena:{nombre:"Lomo con patata y crema", kcal:796, prot:62,
        ing:[["Lomo fresco",250],["Patata",300],["Crema de verduras",250],["Aceite de oliva",10]],
        prep:"Cuece la patata en dados 12-18 min. Cocina el lomo con aceite, ajo y perejil en sartén o air fryer. Reparte la crema en recipientes separados."}},
    mie:{ cocina:"Miércoles", dias:"jueves, viernes y sábado", totalKcal:1841, totalProt:155,
      comida:{nombre:"Pasta boloñesa", kcal:644, prot:60,
        ing:[["Ternera picada 5%",220],["Pasta seca",30],["Tomate triturado",150],["Cebolla y zanahoria",150],["Queso rallado",25],["Aceite de oliva",5]],
        prep:"Cuece la pasta al dente. Dora la carne con aceite, añade verduras y tomate y cocina 10 min. Mezcla con pasta y queso."},
      cena:{nombre:"Merluza con boniato y guisantes", kcal:842, prot:68,
        ing:[["Merluza",300],["Boniato",350],["Guisantes",200],["Aceite de oliva",15]],
        prep:"Cocina el boniato en dados en air fryer a 190 °C durante 18-25 min. Cocina la merluza a 180 °C durante 10-15 min según grosor. Cuece los guisantes según el envase."}}
  }},
  { n:2, lotes:{
    dom:{ cocina:"Domingo", dias:"lunes, martes y miércoles", totalKcal:1847, totalProt:131,
      comida:{nombre:"Arroz con pollo BBQ", kcal:687, prot:53,
        ing:[["Contramuslo sin piel",250],["Arroz congelado",110],["Pimiento y cebolla",200],["Barbacoa",25],["Aceite de oliva",5]],
        prep:"Saltea el pollo troceado hasta que esté hecho. Añade verduras, salsa y arroz preparado según el envase."},
      cena:{nombre:"Salmón con patatas y crema", kcal:804, prot:50,
        ing:[["Salmón",200],["Patata",300],["Crema de verduras",250],["Aceite de oliva",5]],
        prep:"Cuece las patatas. Cocina el salmón en air fryer a 180 °C unos 10-15 min con ajo y perejil. Guarda la crema aparte."}},
    mie:{ cocina:"Miércoles", dias:"jueves, viernes y sábado", totalKcal:1851, totalProt:158,
      comida:{nombre:"Pasta cremosa con pollo", kcal:678, prot:69,
        ing:[["Pollo",250],["Pasta seca",35],["Nata",40],["Cebolla",150],["Queso rallado",20],["Aceite de oliva",5]],
        prep:"Cuece la pasta al dente. Saltea pollo y cebolla; añade nata y queso a fuego suave. Mezcla. Al recalentar, remueve con un poco de agua si la salsa se separa."},
      cena:{nombre:"Patatas con ternera y queso", kcal:818, prot:61,
        ing:[["Ternera picada 5%",220],["Patata",350],["Pimiento y cebolla",200],["Queso rallado",25],["Aceite de oliva",10]],
        prep:"Cuece las patatas en dados. Dora la ternera con verduras y aceite. Mezcla con patatas y queso hasta que se funda."}}
  }},
  { n:3, lotes:{
    dom:{ cocina:"Domingo", dias:"lunes, martes y miércoles", totalKcal:1851, totalProt:154,
      comida:{nombre:"Arroz con ternera y verduras", kcal:692, prot:59,
        ing:[["Ternera picada 5%",250],["Arroz congelado",110],["Pimiento y cebolla",200],["Tomate triturado",100],["Aceite de oliva",10]],
        prep:"Dora la ternera, añade verduras y tomate y cocina 8-10 min. Mezcla con el arroz preparado según el envase."},
      cena:{nombre:"Pollo con boniato y crema", kcal:804, prot:67,
        ing:[["Pollo",250],["Boniato",350],["Crema de verduras",250],["Aceite de oliva",10]],
        prep:"Cocina el boniato en dados a 190 °C unos 18-25 min. Cocina el pollo con ajo y pimentón en sartén o air fryer. Guarda la crema aparte."}},
    mie:{ cocina:"Miércoles", dias:"jueves, viernes y sábado", totalKcal:1855, totalProt:151,
      comida:{nombre:"Pasta con cerdo y tomate", kcal:694, prot:57,
        ing:[["Cerdo picado magro",220],["Pasta seca",35],["Tomate triturado",150],["Cebolla y zanahoria",150],["Queso rallado",20],["Aceite de oliva",5]],
        prep:"Cuece la pasta al dente. Dora la carne, añade verduras y tomate y cocina 10 min. Mezcla con pasta y queso."},
      cena:{nombre:"Pasta con atún y tomate", kcal:806, prot:66,
        ing:[["Atún al natural escurrido",180],["Pasta seca",90],["Tomate triturado",150],["Pimiento y cebolla",200],["Queso rallado",25],["Aceite de oliva",10]],
        prep:"Cuece la pasta al dente. Saltea verduras, añade tomate y cocina 8 min. Incorpora atún escurrido, pasta y queso."}}
  }}
];

/* compra fija: [nombre, cantidad por día, unidad]; sin cantidad = revisar despensa */
let COMPRA_FIJA = [
  ["Tortitas de arroz",4,"ud"],["Lomo embuchado (paquete de 60 g)",1,"paq"],
  ["Leche",200,"ml"],["Café"],["Aceite de oliva"],
  ["Ajo"],["Perejil"],["Pimentón"]
];

let COCINA = {
  rutina:"Pon la olla con pasta, patata o boniato. Cocina la proteína de la cena en air fryer o sartén mientras preparas la comida en sartén. Prepara el arroz según el envase. Divide cada receta en tres partes iguales. Tiempo orientativo: 25-35 min activos, 40-60 min totales, según capacidad de los aparatos.",
  nevera:[
    "Enfría en recipientes poco profundos y refrigera o congela antes de 2 horas (el arroz, idealmente antes de 1 hora).",
    "Nevera a 4 °C o menos; congelador a -18 °C.",
    "Guarda las dos raciones del día siguiente en nevera y congela las cuatro restantes.",
    "Si el arroz no se consumirá dentro de 24 h desde su cocción, congélalo también.",
    "Descongela en nevera la noche anterior y recalienta una sola vez a 74 °C en el centro.",
    "Patata y nata pueden cambiar de textura al congelar."
  ],
  temps:[["Pollo","74 °C"],["Carne picada","71 °C"],["Pescado","63 °C"],["Lomo entero","63 °C + 3 min de reposo"],["Recalentado","74 °C en el centro"]],
  avisos:[
    "Objetivo inicial aproximado: 1.800 kcal y 130-160 g de proteína al día. Puede ser un déficit considerable; no reduzcas más sin revisar recuperación y rendimiento.",
    "«Sin postres» no significa evitar fruta o lácteos: el menú puede quedar corto en fibra, calcio y variedad de micronutrientes. Valora incorporarlos en las tomas existentes, ajustando cantidades, con un dietista-nutricionista.",
    "Las cifras se han recalculado desde los ingredientes con valores genéricos, no con etiquetas verificadas. No se han confirmado condiciones médicas ni alergias.",
    "Domingo de consumo: una comida libre y otra planificada, no incluidas en las cantidades. Prepara una cuarta ración si lo deseas.",
    "Si hay fatiga, hambre persistente, peor rendimiento o pérdida rápida, aumenta la ingesta y consulta a un dietista-nutricionista. Si no hay cambios tras 2-3 semanas, revisa etiquetas y actividad antes de recortar."
  ]
};

/* ---- planes por persona ---- */
let HYROX = null;
let HORAS = {comida:"13:30-14:00", cena:"20:30-21:00", libre:"13:30-14:00 y 20:30-21:00"};
let DOMINGO = {nom:"Domingo de consumo", txt:"Una comida libre y otra planificada · no contabilizadas en el plan", com:"Comida libre", cen:"Cena planificada"};
let DEPORTE = "BJJ";
let COMPRA_TIT = "Revisa la despensa";
let PESOS_NOTA = "Pesos en crudo, salvo el arroz congelado (tal como se vende) y el atún escurrido.";
let COMPRA_NOTA = "No se incluyen postres. Pesos en crudo, salvo el arroz congelado (tal como se vende) y el atún escurrido.";
let AJUSTES_NOTA = "Punto de partida del plan: hombre de 24 años, 164 cm, trabajo sedentario, BJJ lunes, martes, jueves y viernes de 18:30 a 20:00.";
const PLAN_ALV = {FIJO, OBJETIVO, SEMANAS, COMPRA_FIJA, COCINA, HYROX, HORAS, DOMINGO, DEPORTE, COMPRA_TIT, PESOS_NOTA, COMPRA_NOTA, AJUSTES_NOTA};

/* ---------- Magdalena: recetas de su app de nutrición, cuadradas en las tandas ---------- */
const R_MAG = {
  /* desayunos 11:00 */
  huevoAguacate:{nombre:"Huevo revuelto con aguacate", kcal:356, prot:16, fresco:true,
    ing:[["Huevo",120],["Aguacate",60],["Aceite de oliva",9]],
    prep:"Bate los huevos con una pizca de sal y cuájalos a fuego suave con el aceite, removiendo. Sírvelos con el aguacate en láminas."},
  batidoMermelada:{nombre:"Queso batido con mermelada light y nueces", kcal:328, prot:20, fresco:true,
    ing:[["Queso fresco batido 0 %",199],["Nueces",32],["Mermelada light de fresa",24]],
    prep:"Pon el queso batido en un bol, añade la mermelada por encima y termina con las nueces troceadas."},
  yogurWhey:{nombre:"Yogur natural con arándanos y proteína", kcal:316, prot:34, fresco:true,
    ing:[["Yogur natural",251],["Arándanos",60],["Proteína whey",30]],
    prep:"Mezcla la proteína en polvo con el yogur hasta que no queden grumos y reparte los arándanos por encima."},
  cottageRojosD:{nombre:"Queso cottage con frutos rojos", kcal:316, prot:29, fresco:true,
    ing:[["Queso cottage",250],["Moras",43],["Frambuesas",43],["Arándanos",43]],
    prep:"Sirve el cottage en un bol y pon encima los arándanos, las frambuesas y las moras."},
  /* meriendas 17:00 */
  smoothie:{nombre:"Queso batido con smoothie de frutos rojos, almendras y nueces", kcal:263, prot:21, fresco:true,
    ing:[["Queso fresco batido 0 %",195],["Leche semidesnatada (ml)",49],["Fresas",32],["Frambuesas",32],["Arándanos",32],["Almendras naturales",8],["Nueces",8]],
    prep:"Tritura los frutos rojos con la leche (valen congelados). En un vaso alterna dos capas de smoothie y dos de queso batido y termina con los frutos secos."},
  cottageMiel:{nombre:"Queso cottage con miel y arándanos", kcal:259, prot:23, fresco:true,
    ing:[["Queso cottage",200],["Arándanos",50],["Miel",10]],
    prep:"Sirve el cottage, riégalo con la miel y añade los arándanos."},
  batidoNueces:{nombre:"Queso batido con nueces", kcal:328, prot:25, fresco:true,
    ing:[["Queso fresco batido 0 %",250],["Nueces",30]],
    prep:"Sirve el queso batido con las nueces troceadas por encima. La proteína es una estimación: su app no la mostraba."},
  batidoPistachos:{nombre:"Queso batido con pistachos y miel", kcal:263, prot:17, fresco:true,
    ing:[["Queso fresco batido 0 %",151],["Pistachos crudos",25],["Miel",13]],
    prep:"Sirve el queso batido con la miel y los pistachos pelados por encima."},
  cottageRojosM:{nombre:"Queso cottage con frutos rojos", kcal:258, prot:24, fresco:true,
    ing:[["Queso cottage",208],["Moras",33],["Frambuesas",33],["Arándanos",33]],
    prep:"Sirve el cottage en un bol y pon encima los arándanos, las frambuesas y las moras."},
  yogurPro:{nombre:"Yogur proteico con nueces y miel", kcal:263, prot:17, fresco:true,
    ing:[["Yogur rico en proteínas",192],["Nueces",15],["Miel",15]],
    prep:"Pon el yogur en un vaso, añade la miel y las nueces picadas."},
  /* comidas de tupper */
  polloBoniato:{nombre:"Pollo a la plancha con boniato y judías verdes", kcal:679, prot:56,
    ing:[["Pechuga de pollo",231],["Boniato",231],["Judía verde cocida",231],["Aceite de oliva",12]],
    prep:"Cocina el boniato en dados al microondas (8-10 min, tapado) o al horno. Haz la pechuga a la plancha con parte del aceite y saltea las judías con el resto. Reparte en 3 tuppers."},
  merluzaPatata:{nombre:"Merluza a la plancha con patata salteada", kcal:471, prot:44,
    ing:[["Merluza",236],["Patata",236],["Cebollino",12],["Aceite de oliva",12]],
    prep:"Corta la patata en gajos, hazla 10 min al microondas con un poco de aceite y dórala en la sartén. Marca la merluza con el resto del aceite sin pasarla. Termina con cebollino, sal y pimienta."},
  garbanzosAtun:{nombre:"Ensalada de garbanzos con atún, queso fresco y pimiento asado", kcal:520, prot:47,
    ing:[["Garbanzos cocidos",200],["Pimiento rojo asado en conserva",100],["Atún en aceite",80],["Queso fresco",75]],
    prep:"Lava y escurre los garbanzos. Mézclalos con el pimiento en tiras, el atún escurrido y el queso fresco en dados. Se come fría; aliña al momento con sal."},
  muslosBoniato:{nombre:"Muslos de pollo con boniato y piñones al horno", kcal:505, prot:44,
    ing:[["Muslo de pollo",200],["Boniato",200],["Piñones",6],["Aceite de oliva",4]],
    prep:"Horno a 200 °C. Pon en una fuente untada de aceite los muslos, el boniato en tacos y los piñones, con tomillo, sal y pimienta. Baja a 180 °C y hornea 30-40 min, tapado con papel de horno para que quede jugoso."},
  salmonGarbanzos:{nombre:"Salmón con garbanzos, espinacas y tomates cherry", kcal:604, prot:48,
    ing:[["Garbanzos cocidos",200],["Salmón",150],["Tomates cherry",80],["Espinacas",70],["Limón",30],["Aceite de oliva",5]],
    prep:"Saltea los garbanzos con las espinacas y los cherry partidos. Haz el salmón a la plancha o al horno con limón. Reparte en 3 tuppers."},
  lomoPatata:{nombre:"Lomo de cerdo a la plancha con patata salteada", kcal:495, prot:47,
    ing:[["Lomo alto de cerdo",200],["Patata",200],["Aceite de oliva",6]],
    prep:"Cuece la patata en dados al vapor. Haz el lomo a la plancha con sal y pimienta y saltea la patata junto a la carne con el aceite."},
  /* cenas de tupper */
  lubina:{nombre:"Lubina a la plancha con salteado de pimientos y cebolla", kcal:332, prot:36,
    ing:[["Lubina",180],["Pimiento amarillo",60],["Pimiento rojo",60],["Pimiento verde",60],["Cebolla",50],["Limón",40],["Aceite de oliva",8],["Perejil",5]],
    prep:"Saltea los pimientos y la cebolla en juliana con el aceite y sal. Marca la lubina 2 min por lado. Sirve sobre la cama de verduras con rodajas de limón y perejil."},
  hamburguesa:{nombre:"Hamburguesa de pollo con tomate troceado", kcal:367, prot:36,
    ing:[["Hamburguesa de pollo",180],["Tomate",258],["Aceite de oliva",7]],
    prep:"Dora la hamburguesa a la plancha por los dos lados. Guarda el tomate aparte y trocéalo al servir, con el aceite, sal y especias."},
  rodaballo:{nombre:"Rodaballo al horno con salsa de yogur, brócoli y tomates cherry", kcal:384, prot:41,
    ing:[["Rodaballo",200],["Brócoli congelado",200],["Tomates cherry",102],["Yogur natural",68],["Zumo de limón (ml)",7],["Aceite de oliva",7]],
    prep:"Hornea el rodaballo con el aceite, sal y pimienta a 200 °C unos 15 min. Cuece el brócoli al vapor. Mezcla el yogur con el limón y el eneldo y guárdalo aparte para el momento de servir."},
  tortilla:{nombre:"Tortilla de espinacas", kcal:336, prot:24,
    ing:[["Huevo",174],["Espinacas",73],["Aceite de oliva",7]],
    prep:"Saltea las espinacas con el aceite, añade el huevo batido con sal y cuaja la tortilla por los dos lados."},
  polloPimientos:{nombre:"Pechuga de pollo con salteado de pimientos", kcal:335, prot:44,
    ing:[["Pechuga de pollo",200],["Pimiento rojo",100],["Pimiento verde",100],["Aceite de oliva",7]],
    prep:"Saltea los pimientos en tiras con el aceite. Haz la pechuga a la plancha con sal y pimienta."},
  merluzaSalteado:{nombre:"Merluza a la plancha con salteado de pimiento, cebolla y brócoli", kcal:391, prot:41,
    ing:[["Merluza",200],["Brócoli",200],["Pimiento rojo",83],["Cebolla",83],["Aceite de oliva",8]],
    prep:"Saltea el brócoli, el pimiento y la cebolla con parte del aceite. Haz la merluza a la plancha con romero, sal y pimienta."},
  /* domingo */
  lentejas:{nombre:"Ensalada de lentejas, tomate y cebolla morada", kcal:381, prot:20, fresco:true,
    ing:[["Lentejas cocidas",200],["Tomate",200],["Cebolla morada",30],["Aceite de oliva",10],["Perejil",2]],
    prep:"Escurre las lentejas y mézclalas con el tomate y la cebolla picados. Aliña con aceite, sal y perejil."},
  ensaladaPollo:{nombre:"Ensalada de pollo, manzana, espinacas, nueces y arándanos", kcal:374, prot:34, fresco:true,
    ing:[["Pechuga de pollo",150],["Manzana",57],["Espinacas",23],["Nueces",11],["Arándanos rojos deshidratados",11],["Aceite de oliva",6]],
    prep:"Haz la pechuga a la plancha y córtala en tiras. Monta las espinacas con el pollo, la manzana en láminas finas, las nueces y los arándanos. Aliña con aceite, sal y hierbas provenzales."}
};
const loteMag = (cocina, comida, cena, desayuno, merienda) => ({
  cocina, dias: cocina==="Domingo" ? "lunes, martes y miércoles" : "jueves, viernes y sábado",
  comida:R_MAG[comida], cena:R_MAG[cena],
  desayuno:Object.assign({hora:"11:00", tit:"Desayuno"}, R_MAG[desayuno]),
  merienda:Object.assign({hora:"17:00", tit:"Merienda"}, R_MAG[merienda])
});

const PLAN_MAG = {
  FIJO:{},
  OBJETIVO:{kcal:1725, kcalHyrox:1900, porDia:true, protMin:null, protMax:null, pesoIni:null, pesoObj:null},
  SEMANAS:[
    { n:1, lotes:{ dom:loteMag("Domingo","polloBoniato","lubina","yogurWhey","smoothie"),
                   mie:loteMag("Miércoles","merluzaPatata","hamburguesa","huevoAguacate","batidoNueces") }},
    { n:2, lotes:{ dom:loteMag("Domingo","garbanzosAtun","rodaballo","cottageRojosD","batidoPistachos"),
                   mie:loteMag("Miércoles","muslosBoniato","tortilla","batidoMermelada","cottageMiel") }},
    { n:3, lotes:{ dom:loteMag("Domingo","salmonGarbanzos","polloPimientos","yogurWhey","cottageRojosM"),
                   mie:loteMag("Miércoles","lomoPatata","merluzaSalteado","huevoAguacate","yogurPro") }}
  ],
  COMPRA_FIJA:[["Sal","—"],["Pimienta negra","—"],["Tomillo","—"],["Romero","—"],["Eneldo","—"],["Hierbas provenzales","—"],["Especias para la hamburguesa","—"]],
  COCINA:{
    rutina:"En cada tanda cocina la comida y la cena y divide cada receta en 3 raciones iguales. El desayuno y la merienda se preparan cada día al momento.",
    org:"<b>Domingo:</b> 3 comidas y 3 cenas para lunes, martes y miércoles.<br><b>Miércoles:</b> 3 comidas y 3 cenas para jueves, viernes y sábado.<br><b>Martes y jueves, víspera de HYROX:</b> añade 180 g de patata hervida a la cena.<br><b>Domingo:</b> comida y cena frescas, fuera de las tandas.",
    nevera:[
      "Refrigera los platos en recipientes poco profundos antes de 2 h y congela las raciones que comerás después de 2 días, sobre todo las de pescado.",
      "Guarda aparte lo que se estropea al recalentar: el tomate de la hamburguesa y la salsa de yogur del rodaballo.",
      "Descongela en la nevera y recalienta una sola vez."
    ],
    temps: PLAN_ALV.COCINA.temps,
    avisos:[
      "Recetas y cantidades de su app de nutrición. Cada día tiene como objetivo las kcal de lo que le toca comer ese día (entre 1.400 y 1.730, patata de HYROX incluida), siempre por debajo de 1.725 (1.900 con HYROX).",
      "Los añadidos que propone la app (ensalada de tomate o de lechuga, melón con nueces) no están contados. La ensalada de tomate o lechuga se puede añadir sin preocuparse; el melón con nueces suma bastante más.",
      "Conservación: Agencia Catalana de Seguridad Alimentaria y NHS."
    ],
    notasPlan:[
      "Cada tanda trae su comida y su cena de tupper y también su desayuno (11:00) y su merienda (17:00), que se preparan al momento.",
      "El objetivo de kcal de cada día es la suma de lo que le toca ese día: entre 1.400 y 1.730 kcal, siempre por debajo de 1.725 (1.900 con HYROX). Proteína: entre 110 y 150 g al día.",
      "Martes y jueves, víspera de HYROX: añade 180 g de patata hervida a la cena (~140 kcal). Pésala en crudo.",
      "Domingo: comida, ensalada de lentejas, tomate y cebolla morada (381 kcal); cena, ensalada de pollo, manzana, espinacas, nueces y arándanos (374 kcal). Desayuno, cottage con frutos rojos; merienda, queso batido con nueces.",
      "Los añadidos de la app (ensalada de tomate o lechuga, melón con nueces) no están contados en las kcal."
    ]
  },
  HYROX:{dias:[2,4], extra:{nombre:"180 g de patata hervida", kcal:140, g:180}},
  HORAS:{comida:"Comida · 14:00", cena:"Cena · 21:00", libre:"Comida y cena"},
  DOMINGO:{nom:"Domingo fuera de tandas",
    txt:"Comida: ensalada de lentejas, tomate y cebolla morada (381 kcal) · Cena: ensalada de pollo, manzana, espinacas, nueces y arándanos (374 kcal)",
    com:"Comida del domingo", cen:"Cena del domingo",
    recetas:[R_MAG.lentejas, R_MAG.ensaladaPollo],
    desayuno:Object.assign({hora:"11:00", tit:"Desayuno"}, R_MAG.cottageRojosD),
    merienda:Object.assign({hora:"17:00", tit:"Merienda"}, R_MAG.batidoNueces)},
  DEPORTE:"HYROX",
  COMPRA_TIT:"Revisa la despensa",
  PESOS_NOTA:"Pesos en crudo, salvo garbanzos y lentejas cocidos y escurridos, judía verde cocida y conservas escurridas.",
  COMPRA_NOTA:"Pesos en crudo, salvo legumbres cocidas, judía verde cocida y conservas. Incluye desayunos y meriendas de cada tanda (3 días) y 180 g de patata por tanda para la víspera de HYROX. La lista de jueves a sábado suma también el desayuno, la merienda, la comida y la cena del domingo siguiente.",
  AJUSTES_NOTA:null
};
for(const S of PLAN_MAG.SEMANAS) for(const L of Object.values(S.lotes)){
  L.totalKcal = L.comida.kcal+L.cena.kcal+L.desayuno.kcal+L.merienda.kcal;
  L.totalProt = L.comida.prot+L.cena.prot+L.desayuno.prot+L.merienda.prot;
}
const PLANES = {alvaro:PLAN_ALV, magdalena:PLAN_MAG};
function usarPlan(id){
  const P = PLANES[id] || PLAN_ALV;
  ({FIJO, OBJETIVO, SEMANAS, COMPRA_FIJA, COCINA, HYROX, HORAS, DOMINGO, DEPORTE, COMPRA_TIT, PESOS_NOTA, COMPRA_NOTA, AJUSTES_NOTA} = P);
}
function lsKeyDe(id){ return id==="alvaro" ? "plan1800.v1" : "plan1800."+id+".v1"; }
