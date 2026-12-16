// @ts-check
/**
 * listenSeeLessons.js — Guia Interativo "Ouvir & Ver" do Sayr MicroLab (6 idiomas)
 */

export const LISTEN_SEE_LESSONS = Object.freeze([
  {
    id: 'meantone_third',
    temperamentId: 'meantone_quarter',
    rootPc: 0,
    edo: null,
    orientalOffsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    visualModel: 'piano12',
    demoMidis: [60, 64, 67],
    badge: '5/4 Pure',
    copy: {
      pt: {
        title: 'Meantone vs. 12-TET (Terça Pura)',
        summary: 'Toca C–E–G em Meantone 1/4-Coma: a terça maior cai para 386.3c (5/4 pura) e o batimento cai quase a 0 Hz. Use o botão A/B para comparar com o 12-TET.'
      },
      en: {
        title: 'Meantone vs. 12-TET (Pure Third)',
        summary: 'Plays C–E–G in 1/4-Comma Meantone: the major third narrows to 386.3c (pure 5/4) with near-zero beating. Toggle A/B to hear 12-TET roughness.'
      },
      es: {
        title: 'Meantone vs. 12-TET (Tercera Pura)',
        summary: 'Toca C–E–G en Meantone 1/4-Coma: la tercera mayor baja a 386.3c (5/4 pura) con batimento casi nulo. Alterna A/B para comparar con 12-TET.'
      },
      fr: {
        title: 'Mésotonique vs. 12-TET (Tierce Pure)',
        summary: 'Joue C–E–G en mésotonique 1/4-comma : la tierce majeure vaut 386.3c (5/4 pure), sans battement. Basculez A/B pour comparer au 12-TET.'
      },
      ar: {
        title: 'الميزوتون مقابل 12-TET (الثالثة النقية)',
        summary: 'يعزف C–E–G بضبط ميزوتون ربع كوما: تصبح الثالثة الكبرى 386.3 سنت (5/4 نقية) بلا نبض تقريبا. جرّب زر A/B للمقارنة مع 12-TET.'
      },
      tr: {
        title: 'Meantone vs. 12-TET (Saf Üçlü)',
        summary: '1/4-Koma Meantone ile C–E–G çalar: büyük üçlü 386.3c (saf 5/4) olur ve vuru neredeyse sıfırlanır. 12-TET ile karşılaştırmak için A/B kullanın.'
      }
    }
  },
  {
    id: 'wolf_fifth',
    temperamentId: 'meantone_quarter',
    rootPc: 0,
    edo: null,
    orientalOffsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    visualModel: 'piano12',
    demoMidis: [56, 63],
    badge: 'Wolf 737.6c',
    copy: {
      pt: {
        title: 'A Quinta do Lobo (G#–Eb)',
        summary: 'O preço das terças puras no Meantone: a quinta G#–Eb acumula o excesso de 35.7c e uiva rapidamente na Matriz de Batimentos.'
      },
      en: {
        title: 'The Wolf Fifth (G#–Eb)',
        summary: 'The price of pure thirds in Meantone: the G#–Eb fifth absorbs +35.7c of excess and howls rapidly in the Beating Matrix.'
      },
      es: {
        title: 'La Quinta del Lobo (G#–Eb)',
        summary: 'El precio de las terceras puras en Meantone: la quinta G#–Eb acumula +35.7c y aúlla rápidamente en la Matriz de Batimentos.'
      },
      fr: {
        title: 'La Quinte du Loup (G#–Eb)',
        summary: 'Le prix des tierces pures en mésotonique : la quinte G#–Eb accumule +35.7c et hurle dans la Matrice de Battements.'
      },
      ar: {
        title: 'خامسة الذئب (G#–Eb)',
        summary: 'ثمن الثالثات النقية في الميزوتون: تتجمع زيادة 35.7 سنت في خامسة G#–Eb فتنتج نبضا سريعا واضحا في مصفوفة النبضات.'
      },
      tr: {
        title: 'Kurt Beşlisi (G#–Eb)',
        summary: 'Meantone saf üçlülerinin bedeli: G#–Eb beşlisi +35.7c fazlalık toplar ve Vuru Matrisinde belirgin hızlı vuru üretir.'
      }
    }
  },
  {
    id: 'just_triad',
    temperamentId: 'just_5limit',
    rootPc: 0,
    edo: null,
    orientalOffsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    visualModel: 'piano12',
    demoMidis: [60, 64, 67],
    badge: '4:5:6',
    copy: {
      pt: {
        title: 'Entonação Justa 5-Limit (4:5:6)',
        summary: 'Tríade maior com razões inteiras exatas (1/1, 5/4 e 3/2). Observe os 3 pares zerando os batimentos simultaneamente no Astrolábio e na tabela.'
      },
      en: {
        title: '5-Limit Just Intonation (4:5:6)',
        summary: 'Major triad locked to exact integer ratios (1/1, 5/4, 3/2). Watch all three pairs drop to 0.00 Hz beating in the table and Astrolabe.'
      },
      es: {
        title: 'Entonación Justa 5-Limit (4:5:6)',
        summary: 'Tríada mayor con razones enteras exactas (1/1, 5/4 y 3/2). Observa los tres pares caer a 0.00 Hz de batimento en la tabla.'
      },
      fr: {
        title: 'Intonation Juste 5-Limit (4:5:6)',
        summary: 'Accord majeur sur rapports entiers exacts (1/1, 5/4, 3/2). Les trois paires tombent à 0.00 Hz de battement dans le tableau.'
      },
      ar: {
        title: 'الضبط الطبيعي الخماسي (4:5:6)',
        summary: 'ثلاثي كبير بنسب عددية صحيحة تماما (1/1 و5/4 و3/2). راقب انخفاض النبضات إلى 0.00 هرتز في الجدول والإسطرلاب.'
      },
      tr: {
        title: '5-Limit Doğal Entonasyon (4:5:6)',
        summary: 'Tam sayı oranlarına kilitli majör akor (1/1, 5/4, 3/2). Üç çiftin de 0.00 Hz vuruya indiğini tabloda izleyin.'
      }
    }
  },
  {
    id: 'maqam_rast',
    temperamentId: 'arabic_24tet',
    rootPc: 0,
    edo: null,
    orientalOffsets: [0, 0, 0, 0, -50, 0, 0, 0, 0, 0, 0, -50],
    visualModel: 'tet24',
    demoMidis: [60, 64, 67],
    badge: '24-TET Rast',
    copy: {
      pt: {
        title: 'Maqam Rast (Terça Neutra -50c)',
        summary: 'Ativa o palco de 24 teclas por oitava e o Oriental Tuner em Rast (E½b e B½b em -50c). Compare a terça neutra de 350c com a maior e a menor.'
      },
      en: {
        title: 'Maqam Rast (Neutral Third -50c)',
        summary: 'Switches to the 24-key octave stage with Oriental Tuner in Rast (E half-flat and B half-flat at -50c) to hear the 350c neutral third.'
      },
      es: {
        title: 'Maqam Rast (Tercera Neutra -50c)',
        summary: 'Activa el teclado de 24 teclas por octava y el afinador oriental en Rast (E½b y B½b a -50c) para escuchar la tercera neutra de 350c.'
      },
      fr: {
        title: 'Maqam Rast (Tierce Neutre -50c)',
        summary: 'Active le clavier 24 touches par octave et l accordeur oriental en Rast (E demi-bémol et B demi-bémol à -50c).'
      },
      ar: {
        title: 'مقام الراست (الثالثة الوسطى -50c)',
        summary: 'يفعّل لوحة 24 مفتاحا للأوكتاف مع ضبط الراست (مي نصف بيمول وسي نصف بيمول عند -50 سنت) لسماع الثالثة الوسطى 350 سنت.'
      },
      tr: {
        title: 'Rast Makamı (Nötr Üçlü -50c)',
        summary: 'Oktav başına 24 tuşlu klavyeyi ve Rast (-50c E ve B) ayarını açarak 350c nötr üçlüyü doğrudan dinletir.'
      }
    }
  },
  {
    id: 'edo_19',
    temperamentId: 'equal_12tet',
    rootPc: 0,
    edo: 19,
    orientalOffsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    visualModel: 'edo_keys',
    demoMidis: [60, 66, 71],
    badge: '19-EDO',
    copy: {
      pt: {
        title: '19-EDO (Meantone 1/3-Coma Fechado)',
        summary: 'Divide a oitava em 19 passos de 63.16c, oferecendo terças menores quase puras (315.8c) e enarmonia distinta entre D# e Eb.'
      },
      en: {
        title: '19-EDO (Closed 1/3-Comma Meantone)',
        summary: 'Divides the octave into 19 equal 63.16c steps, delivering near-pure minor thirds (315.8c) and distinct D# vs. Eb.'
      },
      es: {
        title: '19-EDO (Meantone 1/3-Coma Cerrado)',
        summary: 'Divide la octava en 19 pasos de 63.16c con terceras menores casi puras (315.8c) y separación real entre D# y Eb.'
      },
      fr: {
        title: '19-EDO (Mésotonique 1/3-Comma Fermé)',
        summary: 'Divise l octave en 19 pas de 63.16c avec des tierces mineures quasi pures (315.8c) et une distinction nette D# / Eb.'
      },
      ar: {
        title: 'نظام 19-EDO (ميزوتون مغلق)',
        summary: 'يقسم الأوكتاف إلى 19 خطوة متساوية (63.16 سنت)، مما يمنح ثالثات صغرى نقية جدا وتمييزا دقيقا بين الدرجات.'
      },
      tr: {
        title: '19-EDO (Kapalı 1/3-Koma Meantone)',
        summary: 'Oktavı 63.16c boyutunda 19 eşit adıma böler; neredeyse saf küçük üçlüler (315.8c) ve ayrı D# / Eb sunar.'
      }
    }
  },
  {
    id: 'edo_31',
    temperamentId: 'equal_12tet',
    rootPc: 0,
    edo: 31,
    orientalOffsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    visualModel: 'isomorphic',
    demoMidis: [60, 70, 78, 85],
    badge: '31-EDO + Iso',
    copy: {
      pt: {
        title: '31-EDO na Grade Isomórfica (Huygens)',
        summary: 'Aproxima o Meantone 1/4-Coma e a 7ª harmônica (7/4) sem nenhuma Quinta do Lobo, exibido na Grade Isomórfica Wicki-Hayden.'
      },
      en: {
        title: '31-EDO on Isomorphic Grid (Huygens)',
        summary: 'Approximates 1/4-Comma Meantone and the harmonic seventh (7/4) with zero Wolf Fifth, mapped onto the Wicki-Hayden Isomorphic Grid.'
      },
      es: {
        title: '31-EDO en Cuadrícula Isomórfica (Huygens)',
        summary: 'Aproxima Meantone 1/4-Coma y la séptima armónica (7/4) sin Quinta del Lobo, mapeado en la cuadrícula isomórfica Wicki-Hayden.'
      },
      fr: {
        title: '31-EDO sur Grille Isomorphe (Huygens)',
        summary: 'Approche le mésotonique 1/4-comma et la septième harmonique (7/4) sans quinte du loup sur la grille isomorphe Wicki-Hayden.'
      },
      ar: {
        title: 'نظام 31-EDO على الشبكة المتماثلة',
        summary: 'يقارب الميزوتون والسابعة التوافقية (7/4) دون خامسة ذئب، معروضا على شبكة ويكي-هايدن المتماثلة.'
      },
      tr: {
        title: 'İzomorfik Izgarada 31-EDO (Huygens)',
        summary: 'Kurt beşlisi olmadan 1/4-Koma Meantone ve armonik yediliyi (7/4) Wicki-Hayden izomorfik ızgarasında sunar.'
      }
    }
  },
  {
    id: 'makam_rast_53',
    temperamentId: 'turkish_53tet',
    rootPc: 0,
    edo: 53,
    orientalOffsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    visualModel: 'piano24',
    demoMidis: [60, 69, 77, 82, 91],
    badge: '53-TET Rast',
    copy: {
      pt: {
        title: '53-TET Otomano & Komas Holdrianos',
        summary: 'Ativa a divisão em 53 komas Holdrianos (1 H = 22.64c) para ouvir terças e quintas quase puras da teoria otomana e comparar o desvio no Comparador A vs. B.'
      },
      en: {
        title: '53-TET Ottoman & Holdrian Commas',
        summary: 'Loads 53-EDO Holdrian commas (1 H = 22.64c) to audition near-pure Ottoman intervals and inspect exact comma deviations in the A vs. B Comparator.'
      },
      es: {
        title: '53-TET Otomano y Komas Holdrianos',
        summary: 'Activa la división en 53 komas Holdrianos (1 H = 22.64c) para escuchar intervalos otomanos casi puros e inspeccionar los desvíos en el Comparador A vs. B.'
      },
      fr: {
        title: '53-TET Ottoman & Komas Holdriens',
        summary: 'Charge la division en 53 komas Holdriens (1 H = 22.64c) pour écouter des intervalles ottomans quasi purs et observer les écarts dans le Comparateur A vs. B.'
      },
      ar: {
        title: 'نظام 53-TET العثماني وكوما هولدريان',
        summary: 'يفعّل تقسيم 53 كوما هولدريان (1 H = 22.64 سنت) لسماع الأبعاد العثمانية شبه النقية وفحص الانحرافات في مقارن A مقابل B.'
      },
      tr: {
        title: '53-TET Osmanlı ve Holdrian Komaları',
        summary: '53 Holdrian komasını (1 H = 22.64c) etkinleştirerek Osmanlı perdelerini dinler ve A vs. B Karşılaştırıcıda koma farklarını gösterir.'
      }
    }
  },
  {
    id: 'edo19_triads',
    temperamentId: 'equal_12tet',
    rootPc: 0,
    edo: 19,
    orientalOffsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    visualModel: 'isomorphic',
    demoMidis: [60, 65, 71],
    badge: '19-EDO',
    copy: {
      pt: {
        title: '19-EDO & Terças Menores Expressivas',
        summary: 'Explora o temperamento fechado de 19 divisões (Meantone 1/3-Coma) com terças menores 6/5 riquíssimas, mapeado na Grade Isomórfica.'
      },
      en: {
        title: '19-EDO & Expressive Minor Thirds',
        summary: 'Explores the closed 19-division temperament (1/3-Comma Meantone) with deeply consonant 6/5 minor thirds mapped onto the Isomorphic Grid.'
      },
      es: {
        title: '19-EDO y Terceras Menores Expresivas',
        summary: 'Explora el temperamento cerrado de 19 divisiones (Meantone 1/3-Coma) con terceras menores 6/5 muy consonantes en la Cuadrícula Isomórfica.'
      },
      fr: {
        title: '19-EDO & Tierces Mineures Expressives',
        summary: 'Explore le tempérament fermé à 19 divisions (mésotonique 1/3-comma) aux tierces mineures 6/5 très pures sur la Grille Isomorphe.'
      },
      ar: {
        title: 'نظام 19-EDO والثالثات الصغرى التعبيرية',
        summary: 'يستكشف التقسيم المغلق 19-EDO مع ثالثات صغرى 6/5 عالية التوافق معروضة على الشبكة المتماثلة.'
      },
      tr: {
        title: '19-EDO ve Etkileyici Küçük Üçlüler',
        summary: 'İzomorfik ızgarada zengin 6/5 küçük üçlüleriyle 19 eşit bölmeli (1/3-Koma Meantone) sistemi keşfeder.'
      }
    }
  },
  {
    id: 'werckmeister_well',
    temperamentId: 'werckmeister_iii',
    rootPc: 0,
    edo: null,
    orientalOffsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    visualModel: 'piano12',
    demoMidis: [60, 64, 67, 72],
    badge: 'Well-Temp',
    copy: {
      pt: {
        title: 'Werckmeister III — Cor das Tonalidades',
        summary: 'O bom temperamento barroco elimina a Quinta do Lobo e dá personalidade acústica distinta às tonalidades próximas (C) e distantes (F#).'
      },
      en: {
        title: 'Werckmeister III — Baroque Key Colors',
        summary: 'Baroque well-temperament eliminates the unusable Wolf Fifth while giving home keys (C) and distant keys (F#) distinct acoustic colors.'
      },
      es: {
        title: 'Werckmeister III — Color de Tonalidades',
        summary: 'El buen temperamento barroco elimina la Quinta del Lobo inutilizable y otorga color acústico propio a tonalidades cercanas (C) y lejanas (F#).'
      },
      fr: {
        title: 'Werckmeister III — Couleur des Tonalités',
        summary: 'Le bon tempérament baroque supprime la quinte du loup et confère à chaque tonalité une couleur acoustique singulière entre C et F#.'
      },
      ar: {
        title: 'فيركمايستر الثالث — ألوان المقامات الباروكية',
        summary: 'يزيل هذا الضبط الباروكي خامسة الذئب الحادة ويمنح كل درجة ارتكاز لوناً صوتياً مميزاً بين C وF#.'
      },
      tr: {
        title: 'Werckmeister III — Barok Tonalite Renkleri',
        summary: 'Barok iyi temperaman kurt beşlisini ortadan kaldırır ve yakın (C) ile uzak (F#) tonlara farklı akustik renkler verir.'
      }
    }
  },
  {
    id: 'septimal_7th',
    temperamentId: 'equal_12tet',
    rootPc: 0,
    edo: null,
    orientalOffsets: [0, 0, 0, 0, -14, 0, 0, 2, 0, 0, -31, 0],
    visualModel: 'piano12',
    demoMidis: [60, 64, 67, 70],
    badge: '7/4 Pure',
    copy: {
      pt: {
        title: 'Acorde Septimal Puro (4:5:6:7)',
        summary: 'Abaixa a terça (-14c) e a sétima menor (-31c para 7/4 = 969c), revelando um acorde dominante perfeitamente estável sem batimentos ásperos.'
      },
      en: {
        title: 'Pure Septimal Seventh Chord (4:5:6:7)',
        summary: 'Lowers the major third (-14c) and minor seventh (-31c to pure 7/4 = 969c), revealing a remarkably calm dominant chord with minimal beating.'
      },
      es: {
        title: 'Acorde Septimal Puro (4:5:6:7)',
        summary: 'Baja la tercera mayor (-14c) y la séptima menor (-31c a 7/4 = 969c), revelando un acorde dominante estable y casi sin batimentos.'
      },
      fr: {
        title: 'Accord de Septième Septimale Pure (4:5:6:7)',
        summary: 'Abaisse la tierce (-14c) et la septième mineure (-31c vers 7/4 = 969c), dévoilant une dominante limpide presque sans battements.'
      },
      ar: {
        title: 'تآلف السابعة التوافقية النقية (4:5:6:7)',
        summary: 'يخفض الثالثة (-14 سنت) والسابعة الصغرى (-31 سنت نحو 7/4) ليُظهر تآلفاً مستقراً للغاية بلا نبضات خشنة.'
      },
      tr: {
        title: 'Saf Septimal Yedili Akoru (4:5:6:7)',
        summary: 'Büyük üçlüyü (-14c) ve küçük yediliyi (-31c, saf 7/4) indirerek pürüzsüz ve kararlı bir dominant akor duyurur.'
      }
    }
  }
]);

export function getListenSeeLessons(lang) {
  const l = ['pt', 'en', 'es', 'fr', 'ar', 'tr'].includes(lang) ? lang : 'en';
  return LISTEN_SEE_LESSONS.map((item) => ({
    ...item,
    title: item.copy[l].title,
    summary: item.copy[l].summary
  }));
}
