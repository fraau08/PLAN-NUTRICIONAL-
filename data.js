/* ============================================================
   DATOS DE LOS PLANES
   Álvaro: PDF "Plan nutricional 1800 sin postres".
   Magdalena: PDF "Plan de comidas y cenas · 3 semanas", con las tandas de Álvaro.
   Pesos en crudo, salvo arroz congelado tal como se vende, atún y garbanzos escurridos.
   Valores energéticos = estimaciones de cada plan.
   ============================================================ */
let FIJO = {
  cafe:     {hora:"10:30",        nombre:"Café con 200 ml de leche", kcal:94,  prot:6},
  merienda: {hora:"16:30-17:00",  nombre:"4 tortitas de arroz + 60 g de lomo embuchado", kcal:261, prot:22,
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

const PLAN_MAG = {
  FIJO:{},
  OBJETIVO:{kcal:1725, kcalHyrox:1900, protMin:null, protMax:null, pesoIni:null, pesoObj:null},
  SEMANAS:[
    { n:1, lotes:{
      dom:{ cocina:"Domingo", dias:"lunes, martes y miércoles",
        comida:{nombre:"Pollo al curry con arroz", kcal:605,
          ing:[["Pechuga de pollo",160],["Arroz",65],["Pimiento",90],["Calabacín",100],["Cebolla",60],["Leche evaporada (ml)",60],["Aceite de oliva",5]],
          prep:"Con curry y ajo. Cuece el arroz. Dora el pollo en dados y saltéalo con las verduras. Añade ajo, curry y leche evaporada. Cocina a fuego suave hasta que el pollo esté hecho y la salsa espese."},
        cena:{nombre:"Puré de calabacín y pollo al limón", kcal:370,
          ing:[["Pechuga de pollo",180],["Calabacín",250],["Puerro",100],["Aceite de oliva",10]],
          prep:"Con limón y pimienta. Cuece el calabacín y el puerro hasta que estén tiernos. Tritura con un poco del agua de cocción. Dora el pollo y termina con limón y pimienta."}},
      mie:{ cocina:"Miércoles", dias:"jueves, viernes y sábado",
        comida:{nombre:"Albóndigas con patatas", kcal:570,
          ing:[["Ternera picada magra",150],["Patata",250],["Zanahoria",70],["Cebolla",60],["Calabacín",70],["Tomate triturado",150],["Aceite de oliva",5]],
          prep:"Con ajo y orégano. Forma las albóndigas y hornéalas con las patatas en dados. Sofríe las verduras con el tomate, tritura si quieres una salsa lisa y termina de cocinar las albóndigas en la salsa."},
        cena:{nombre:"Puré de calabaza y bacalao", kcal:375,
          ing:[["Bacalao",200],["Calabaza",220],["Zanahoria",130],["Aceite de oliva",10]],
          prep:"Con pimentón y pimienta. Cuece la calabaza y la zanahoria y tritúralas con un poco de agua de cocción. Hornea el bacalao con pimentón y aceite hasta que esté hecho."}}
    }},
    { n:2, lotes:{
      dom:{ cocina:"Domingo", dias:"lunes, martes y miércoles",
        comida:{nombre:"Bacalao con garbanzos", kcal:525,
          ing:[["Bacalao",180],["Garbanzos cocidos",180],["Espinacas",80],["Pimiento",70],["Cebolla",50],["Tomate triturado",150],["Aceite de oliva",5]],
          prep:"Con pimentón dulce. Sofríe el pimiento y la cebolla con el pimentón. Añade tomate, garbanzos y espinacas. Coloca el bacalao encima, tapa y cocina a fuego suave hasta que esté hecho."},
        cena:{nombre:"Puré de brócoli y salmón al limón", kcal:465,
          ing:[["Salmón",150],["Brócoli",250],["Puerro",100],["Aceite de oliva",5]],
          prep:"Con limón y eneldo. Cuece el brócoli y el puerro y tritura con parte del agua. Hornea el salmón con limón, eneldo y aceite hasta que esté hecho."}},
      mie:{ cocina:"Miércoles", dias:"jueves, viernes y sábado",
        comida:{nombre:"Pollo fajita con arroz y salsa de lima", kcal:570,
          ing:[["Pechuga de pollo",160],["Arroz",65],["Pimiento",180],["Cebolla",70],["Yogur natural",60],["Aceite de oliva",5]],
          prep:"Con lima, comino y pimentón ahumado. Cuece el arroz. Saltea las tiras de pollo con pimiento, cebolla, comino y pimentón. Mezcla el yogur con lima y sírvelo aparte, sobre el plato ya caliente."},
        cena:{nombre:"Puré de zanahoria y pollo especiado", kcal:390,
          ing:[["Pechuga de pollo",180],["Zanahoria",170],["Calabacín",180],["Aceite de oliva",10]],
          prep:"Con comino y pimentón dulce. Cuece la zanahoria y el calabacín y tritura. Dora el pollo con comino y pimentón y sírvelo junto al puré."}}
    }},
    { n:3, lotes:{
      dom:{ cocina:"Domingo", dias:"lunes, martes y miércoles",
        comida:{nombre:"Pollo al limón con patatas y verduras", kcal:600,
          ing:[["Pechuga de pollo",180],["Patata",320],["Calabacín",150],["Cebolla",100],["Aceite de oliva",10]],
          prep:"Con limón, ajo y orégano. Hornea primero las patatas cortadas pequeñas con cebolla y aceite. Añade el calabacín y el pollo con limón, ajo y orégano. Hornea hasta que el pollo esté hecho."},
        cena:{nombre:"Puré de calabaza y bacalao al ajo", kcal:365,
          ing:[["Bacalao",200],["Calabaza",250],["Puerro",100],["Aceite de oliva",10]],
          prep:"Con ajo y perejil. Cuece la calabaza y el puerro y tritura. Hornea el bacalao con ajo, perejil y aceite hasta que esté hecho."}},
      mie:{ cocina:"Miércoles", dias:"jueves, viernes y sábado",
        comida:{nombre:"Arroz con ternera y verduras", kcal:605,
          ing:[["Ternera picada magra",150],["Arroz",65],["Calabacín",100],["Pimiento",100],["Cebolla",50],["Tomate triturado",120],["Aceite de oliva",5]],
          prep:"Con ajo y pimentón ahumado. Cuece el arroz. Dora la ternera, añade las verduras y sofríe. Incorpora el tomate y el pimentón, deja reducir la salsa y mezcla con el arroz."},
        cena:{nombre:"Puré de calabacín y salmón", kcal:470,
          ing:[["Salmón",150],["Calabacín",250],["Guisantes",100],["Aceite de oliva",5]],
          prep:"Con limón y pimienta. Cuece el calabacín y los guisantes y tritura con parte del agua. Hornea el salmón con aceite, pimienta y limón hasta que esté hecho."}}
    }}
  ],
  COMPRA_FIJA:[["Ajo","—"],["Limón","—"],["Lima","—"],["Pimienta","—"],["Pimentón dulce","—"],["Pimentón ahumado","—"],["Curry","—"],["Comino","—"],["Orégano","—"],["Eneldo","—"],["Perejil","—"]],
  COCINA:{
    rutina:"En cada tanda cocina la comida y la cena y divide cada receta en 3 raciones iguales.",
    org:"<b>Domingo:</b> 3 comidas y 3 cenas para lunes, martes y miércoles.<br><b>Miércoles:</b> 3 comidas y 3 cenas para jueves, viernes y sábado.<br><b>Martes y jueves, víspera de HYROX:</b> añade 180 g de patata hervida a la cena.<br><b>Domingo:</b> comidas flexibles, fuera de las tandas.",
    nevera:[
      "Refrigera los platos en recipientes poco profundos antes de 2 h y congela las raciones que comerás después de 2 días.",
      "Para el arroz, enfría en 1 h y congela las raciones que no comerás en 24 h.",
      "Descongela en la nevera y recalienta el arroz una sola vez."
    ],
    temps: PLAN_ALV.COCINA.temps,
    avisos:[
      "Las kcal corresponden a cada plato. Suma desayuno y merienda para ver cuánto te falta para tu objetivo (1.900 con HYROX y 1.725 sin HYROX).",
      "Algunos días necesitarás ampliar las raciones o completar la cena, por ejemplo, con arroz, patata o queso fresco batido.",
      "Conservación: Agencia Catalana de Seguridad Alimentaria y NHS."
    ],
    notasPlan:[
      "Martes y jueves, víspera de HYROX: añade 180 g de patata hervida a la cena (~140 kcal). Pésala en crudo. Puedes servirla aparte o triturarla con el puré.",
      "Domingo, comidas flexibles: para comer, ensalada de garbanzos, atún, tomate y pepino; para cenar, puré de verduras con tortilla. Si las eliges, añade los ingredientes a tu compra.",
      "Las kcal corresponden a cada plato. Suma desayuno y merienda: objetivo 1.900 kcal con HYROX y 1.725 sin HYROX."
    ]
  },
  HYROX:{dias:[2,4], extra:{nombre:"180 g de patata hervida", kcal:140, g:180}},
  HORAS:{comida:"Comida", cena:"Cena", libre:"Comida y cena"},
  DOMINGO:{nom:"Domingo de comidas flexibles", txt:"Comida: ensalada de garbanzos, atún, tomate y pepino · Cena: puré de verduras con tortilla", com:"Comida flexible", cen:"Cena flexible"},
  DEPORTE:"HYROX",
  COMPRA_TIT:"Revisa la despensa",
  PESOS_NOTA:"Pesos en crudo, salvo garbanzos escurridos.",
  COMPRA_NOTA:"Pesos en crudo, salvo garbanzos escurridos. Incluye 180 g de patata por tanda para la cena de la víspera de HYROX. Las comidas flexibles del domingo no están incluidas.",
  AJUSTES_NOTA:null
};
const PLANES = {alvaro:PLAN_ALV, magdalena:PLAN_MAG};
function usarPlan(id){
  const P = PLANES[id] || PLAN_ALV;
  ({FIJO, OBJETIVO, SEMANAS, COMPRA_FIJA, COCINA, HYROX, HORAS, DOMINGO, DEPORTE, COMPRA_TIT, PESOS_NOTA, COMPRA_NOTA, AJUSTES_NOTA} = P);
}
function lsKeyDe(id){ return id==="alvaro" ? "plan1800.v1" : "plan1800."+id+".v1"; }
