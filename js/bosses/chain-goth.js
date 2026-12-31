// Goodbye Goth - the Chain Goth fight (Level 1, and the harder Level 2 version):
// her art, timings, AI and drawing.
// V10.67: moved here unchanged from js/levels/level1.js. Values shared with the
// rest of the fight screen are read and written through S (see level1.js).
import { playSfx, playChainThud } from '../audio.js?v=12240';
import { ringFlashAlpha, drawAttackRing, prefOn, SH, kickShake } from '../engine/shared.js?v=12240';

const CHAIN_ATLAS_DATA = {"intro":{"size":[4079,4542],"scale":0.64,"frames":[[0,0,262,400,-207,-620],[264,0,262,400,-207,-620],[528,0,262,400,-207,-620],[792,0,262,400,-207,-620],[1056,0,262,400,-207,-620],[1320,0,262,400,-207,-620],[1584,0,262,400,-207,-620],[1848,0,262,400,-207,-620],[2112,0,262,400,-207,-620],[2376,0,262,400,-207,-620],[2640,0,262,400,-207,-620],[2904,0,262,400,-207,-620],[3168,0,262,400,-207,-620],[3432,0,262,400,-207,-620],[3696,0,262,400,-207,-620],[0,402,262,400,-207,-620],[264,402,262,400,-207,-620],[528,402,262,400,-207,-620],[792,402,262,400,-207,-620],[1056,402,262,400,-207,-620],[1320,402,262,400,-207,-620],[1584,402,264,400,-209,-620],[1850,402,264,400,-209,-620],[2116,402,264,399,-209,-619],[2382,402,264,400,-209,-619],[2648,402,265,400,-209,-619],[2915,402,265,399,-209,-619],[3182,402,265,399,-209,-619],[3449,402,265,399,-209,-619],[3716,402,266,399,-209,-619],[0,804,266,399,-209,-619],[268,804,266,396,-209,-617],[536,804,266,395,-209,-617],[804,804,267,394,-210,-615],[1073,804,267,394,-210,-615],[1342,804,269,395,-210,-617],[1613,804,269,395,-210,-617],[1884,804,270,395,-210,-617],[2156,804,270,395,-210,-617],[2428,804,274,395,-210,-617],[2704,804,274,395,-210,-617],[2980,804,285,395,-210,-617],[3267,804,285,395,-210,-617],[3554,804,328,396,-210,-619],[0,1205,327,396,-209,-619],[329,1205,322,396,-209,-619],[653,1205,322,396,-209,-619],[977,1205,328,398,-249,-620],[1307,1205,329,398,-249,-620],[1638,1205,286,399,-307,-622],[1926,1205,286,399,-307,-622],[2214,1205,337,399,-379,-622],[2553,1205,337,399,-379,-622],[2892,1205,399,402,-467,-626],[3293,1205,399,402,-467,-626],[0,1609,426,426,-501,-664],[428,1609,426,426,-501,-664],[856,1609,420,424,-474,-656],[1278,1609,420,424,-474,-656],[1700,1609,340,424,-210,-656],[2042,1609,340,424,-210,-656],[2384,1609,337,404,-214,-626],[2723,1609,337,404,-214,-626],[3062,1609,371,422,-216,-654],[3435,1609,371,402,-216,-622],[0,2037,381,404,-214,-626],[383,2037,381,400,-214,-619],[766,2037,407,402,-214,-622],[1175,2037,404,398,-210,-615],[1581,2037,404,399,-210,-617],[1987,2037,407,396,-209,-613],[2396,2037,418,396,-209,-613],[2816,2037,419,396,-209,-613],[3237,2037,420,396,-209,-613],[3659,2037,420,396,-209,-613],[0,2443,393,398,-209,-615],[395,2443,393,398,-209,-615],[790,2443,395,400,-210,-619],[1187,2443,395,400,-210,-619],[1584,2443,256,401,-281,-620],[1842,2443,256,401,-281,-620],[2100,2443,338,402,-385,-622],[2440,2443,338,402,-385,-622],[2780,2443,407,402,-483,-622],[3189,2443,407,402,-483,-622],[3598,2443,424,442,-501,-685],[0,2887,424,442,-501,-685],[426,2887,410,430,-473,-665],[838,2887,410,430,-473,-665],[1250,2887,255,424,-209,-656],[1507,2887,255,424,-209,-656],[1764,2887,341,407,-210,-629],[2107,2887,341,407,-210,-629],[2450,2887,336,406,-214,-627],[2788,2887,336,406,-214,-627],[3126,2887,371,406,-216,-627],[3499,2887,371,402,-216,-622],[0,3331,386,403,-212,-624],[388,3331,394,400,-212,-619],[784,3331,401,400,-210,-619],[1187,3331,400,398,-210,-615],[1589,3331,412,398,-209,-615],[2003,3331,412,396,-209,-613],[2417,3331,420,395,-209,-612],[2839,3331,420,394,-209,-610],[3261,3331,403,395,-209,-612],[3666,3331,403,395,-209,-612],[0,3736,407,396,-209,-613],[409,3736,407,396,-209,-613],[818,3736,394,399,-209,-617],[1214,3736,394,399,-209,-617],[1610,3736,266,399,-209,-617],[1878,3736,266,399,-209,-617],[2146,3736,265,400,-209,-619],[2413,3736,265,400,-209,-619],[2680,3736,264,401,-209,-620],[2946,3736,264,401,-209,-620],[3212,3736,264,401,-209,-620],[3478,3736,264,401,-209,-620],[3744,3736,264,401,-209,-620],[0,4139,264,401,-209,-620]]},"walk":{"size":[3693,357],"scale":0.56,"frames":[[0,0,240,352,-172,-624],[242,0,246,354,-168,-630],[490,0,244,355,-188,-631],[736,0,264,352,-259,-628],[1002,0,245,347,-261,-618],[1249,0,237,340,-245,-609],[1488,0,223,343,-213,-614],[1713,0,216,348,-173,-623],[1931,0,218,353,-144,-630],[2151,0,225,355,-155,-633],[2378,0,236,352,-217,-632],[2616,0,275,347,-271,-625],[2893,0,278,345,-257,-614],[3173,0,267,347,-225,-614],[3442,0,251,352,-187,-622]]},"swipe":{"size":[4064,953],"scale":0.64,"frames":[[0,0,269,401,-211,-623],[271,0,269,401,-211,-623],[542,0,269,401,-211,-624],[813,0,269,401,-211,-624],[1084,0,268,403,-211,-626],[1354,0,263,403,-211,-627],[1619,0,253,408,-211,-630],[1874,0,251,404,-211,-627],[2127,0,268,396,-211,-614],[2397,0,291,396,-211,-614],[2690,0,300,401,-236,-622],[2992,0,356,419,-339,-650],[3350,0,341,398,-385,-619],[3693,0,371,394,-441,-620],[0,421,477,413,-457,-641],[479,421,502,463,-396,-690],[983,421,390,484,-180,-724],[1375,421,418,530,-182,-799],[1795,421,385,490,-122,-868],[2182,421,386,507,-97,-913]]},"death":{"size":[3913,2242],"scale":0.64,"frames":[[0,0,271,406,-212.5,-626.5625],[273,0,269,405,-212.5,-626.5625],[544,0,273,407,-214.0625,-628.125],[819,0,272,407,-212.5,-628.125],[1093,0,272,407,-214.0625,-628.125],[1367,0,274,407,-214.0625,-626.5625],[1643,0,275,408,-214.0625,-628.125],[1920,0,274,408,-214.0625,-628.125],[2196,0,275,411,-214.0625,-632.8125],[2473,0,274,411,-212.5,-634.375],[2749,0,274,407,-210.9375,-625.0],[3025,0,272,403,-209.375,-617.1875],[3299,0,273,396,-212.5,-606.25],[3574,0,276,390,-215.625,-596.875],[0,413,278,385,-218.75,-589.0625],[280,413,276,373,-217.1875,-571.875],[558,413,277,373,-218.75,-570.3125],[837,413,277,373,-218.75,-570.3125],[1116,413,277,371,-218.75,-568.75],[1395,413,571,373,-671.875,-573.4375],[1968,413,551,404,-671.875,-615.625],[2521,413,604,413,-671.875,-632.8125],[3127,413,371,380,-250.0,-584.375],[3500,413,391,386,-248.4375,-598.4375],[0,828,393,386,-248.4375,-596.875],[395,828,396,385,-248.4375,-593.75],[793,828,386,346,-246.875,-534.375],[1181,828,385,347,-246.875,-534.375],[1568,828,384,347,-246.875,-534.375],[1954,828,381,345,-245.3125,-532.8125],[2337,828,380,347,-246.875,-534.375],[2719,828,377,347,-246.875,-534.375],[3098,828,376,346,-246.875,-532.8125],[3476,828,378,350,-248.4375,-537.5],[0,1216,377,349,-248.4375,-537.5],[379,1216,342,360,-203.125,-551.5625],[723,1216,339,333,-200.0,-570.3125],[1064,1216,315,344,-187.5,-534.375],[1381,1216,336,331,-225.0,-507.8125],[1719,1216,375,321,-309.375,-487.5],[2096,1216,375,321,-306.25,-487.5],[2473,1216,371,321,-303.125,-487.5],[2846,1216,357,312,-284.375,-473.4375],[3205,1216,355,310,-281.25,-470.3125],[3562,1216,351,308,-276.5625,-467.1875],[0,1578,316,305,-223.4375,-464.0625],[318,1578,316,306,-221.875,-464.0625],[636,1578,315,305,-220.3125,-462.5],[953,1578,310,303,-212.5,-459.375],[1265,1578,310,308,-210.9375,-465.625],[1577,1578,308,309,-207.8125,-467.1875],[1887,1578,290,311,-181.25,-470.3125],[2179,1578,290,318,-179.6875,-479.6875],[2471,1578,289,323,-178.125,-487.5],[2762,1578,286,326,-173.4375,-493.75],[3050,1578,286,329,-170.3125,-496.875],[3338,1578,284,330,-167.1875,-498.4375],[3624,1578,280,330,-160.9375,-500.0],[0,1910,293,332,-181.25,-501.5625]],"ts":[0.0,1.0,1.5,2.0,3.0,4.0,5.0,6.0,6.5,7.0,7.333,7.667,8.0,8.333,8.667,9.0,9.333,9.667,10.0,11.0,12.0,13.0,14.0,15.0,15.333,15.667,16.0,16.333,16.667,17.0,17.333,17.667,18.0,18.5,19.0,20.0,21.0,22.0,23.0,24.0,24.333,24.667,25.0,25.333,25.667,26.0,26.333,26.667,27.0,27.333,27.667,28.0,28.333,28.667,29.0,29.333,29.667,30.0,30.333,30.667,31.0,31.333,31.667,32.0,32.5,33.0,33.5,34.0,34.333,34.667,35.0,35.333,35.667,36.0,36.333,36.667,37.0,37.333,37.667,38.0,38.333,38.667,39.0,39.333,39.667,40.0,40.333,40.667,41.0,41.333,41.667,42.0,43.0,44.0,45.0,45.333,45.667,46.0,46.333,46.667,47.0,47.333,47.667,48.0,48.5,49.0,49.5,50.0,51.0,52.0,53.0,54.0,55.0,56.0,57.0,58.0,59.0,60.0]},"deathb":{"size":[4031,1520],"scale":0.64,"frames":[[0,0,289,332,-175.0,-501.5625],[291,0,286,331,-173.4375,-501.5625],[579,0,288,332,-175.0,-501.5625],[869,0,288,332,-175.0,-501.5625],[1159,0,287,331,-173.4375,-500.0],[1448,0,289,333,-175.0,-501.5625],[1739,0,290,331,-176.5625,-500.0],[2031,0,291,333,-176.5625,-501.5625],[2324,0,288,332,-173.4375,-501.5625],[2614,0,287,336,-170.3125,-507.8125],[2903,0,283,339,-165.625,-512.5],[3188,0,280,341,-160.9375,-517.1875],[3470,0,279,343,-157.8125,-517.1875],[3751,0,280,344,-159.375,-517.1875],[0,346,284,343,-165.625,-515.625],[286,346,295,344,-181.25,-517.1875],[583,346,297,344,-184.375,-517.1875],[882,346,299,342,-187.5,-515.625],[1183,346,307,341,-198.4375,-514.0625],[1492,346,304,340,-193.75,-514.0625],[1798,346,300,337,-187.5,-512.5],[2100,346,307,336,-196.875,-512.5],[2409,346,311,335,-201.5625,-510.9375],[2722,346,308,333,-198.4375,-509.375],[3032,346,318,333,-200.0,-507.8125],[3352,346,317,330,-185.9375,-504.6875],[3671,346,315,330,-171.875,-501.5625],[0,692,313,332,-168.75,-503.125],[315,692,322,332,-184.375,-503.125],[639,692,330,331,-198.4375,-501.5625],[971,692,337,332,-214.0625,-503.125],[1310,692,343,333,-228.125,-504.6875],[1655,692,346,331,-240.625,-503.125],[2003,692,403,280,-298.4375,-417.1875],[2408,692,473,239,-318.75,-353.125],[2883,692,475,203,-301.5625,-300.0],[3360,692,478,198,-296.875,-290.625],[0,1027,477,190,-290.625,-278.125],[479,1027,477,170,-284.375,-248.4375],[958,1027,490,167,-285.9375,-243.75],[1450,1027,495,163,-285.9375,-237.5],[1947,1027,498,154,-284.375,-226.5625],[2447,1027,518,152,-285.9375,-220.3125],[2967,1027,521,149,-285.9375,-214.0625],[3490,1027,522,141,-284.375,-201.5625],[0,1219,547,149,-285.9375,-212.5],[549,1219,548,148,-284.375,-212.5],[1099,1219,550,149,-284.375,-214.0625],[1651,1219,548,149,-282.8125,-214.0625],[2201,1219,549,142,-284.375,-204.6875],[2752,1219,549,140,-284.375,-200.0],[3303,1219,549,142,-284.375,-203.125],[0,1370,549,143,-284.375,-204.6875],[551,1370,550,144,-285.9375,-206.25],[1103,1370,550,142,-285.9375,-203.125],[1655,1370,550,143,-285.9375,-204.6875],[2207,1370,550,150,-285.9375,-215.625],[2759,1370,550,148,-285.9375,-214.0625],[3311,1370,550,150,-285.9375,-215.625]]},"stun":{"size":[4074,1517],"scale":0.64,"frames":[[0,0,255,380,-235,-588],[257,0,255,380,-235,-590],[514,0,252,382,-235,-592],[768,0,249,383,-235,-594],[1019,0,243,383,-235,-594],[1264,0,238,387,-235,-600],[1504,0,230,389,-234,-604],[1736,0,223,394,-234,-607],[1961,0,217,402,-234,-607],[2180,0,214,402,-228,-601],[2396,0,211,400,-220,-597],[2609,0,216,391,-213,-583],[2827,0,220,380,-211,-570],[3049,0,234,369,-211,-559],[3285,0,251,356,-211,-550],[3538,0,265,353,-211,-545],[3805,0,269,350,-211,-541],[0,404,272,350,-211,-541],[274,404,266,351,-211,-542],[542,404,260,354,-211,-547],[804,404,253,356,-211,-550],[1059,404,249,358,-212,-554],[1310,404,243,359,-212,-556],[1555,404,241,364,-212,-559],[1798,404,243,367,-212,-561],[2043,404,248,365,-212,-558],[2293,404,252,361,-212,-555],[2547,404,262,355,-212,-550],[2811,404,266,352,-212,-545],[3079,404,269,349,-212,-540],[3350,404,266,348,-212,-538],[3618,404,261,350,-212,-541],[0,773,255,353,-213,-545],[257,773,249,355,-213,-549],[508,773,241,358,-212,-555],[751,773,237,362,-212,-561],[990,773,237,367,-212,-564],[1229,773,240,371,-213,-566],[1471,773,243,370,-212,-566],[1716,773,249,370,-212,-566],[1967,773,253,365,-212,-561],[2222,773,261,360,-212,-555],[2485,773,265,356,-212,-551],[2752,773,266,354,-212,-548],[3020,773,266,352,-212,-545],[3288,773,262,353,-212,-545],[3552,773,255,355,-212,-550],[3809,773,250,360,-212,-557],[0,1146,243,363,-212,-563],[245,1146,237,366,-212,-568],[484,1146,237,368,-212,-570],[723,1146,237,369,-212,-570],[962,1146,240,369,-212,-568],[1204,1146,246,365,-212,-562],[1452,1146,252,362,-212,-558],[1706,1146,260,360,-212,-554],[1968,1146,264,355,-212,-548],[2234,1146,266,354,-212,-547],[2502,1146,266,355,-212,-550],[2770,1146,261,359,-212,-556],[3033,1146,256,362,-212,-562]]},"hurt":{"size":[4073,2138],"scale":0.64,"frames":[[0,0,269,400,-211,-622],[271,0,262,400,-211,-622],[535,0,250,399,-211,-621],[787,0,241,402,-213,-625],[1030,0,239,406,-224,-632],[1271,0,243,411,-241,-638],[1516,0,253,415,-265,-645],[1771,0,253,420,-276,-652],[2026,0,248,422,-278,-656],[2276,0,239,426,-262,-660],[2517,0,225,429,-234,-662],[2744,0,220,435,-219,-662],[2966,0,218,433,-213,-657],[3186,0,223,426,-218,-645],[3411,0,234,420,-231,-635],[3647,0,247,413,-249,-625],[0,437,260,410,-263,-619],[262,437,276,407,-279,-615],[540,437,297,406,-295,-614],[839,437,320,410,-307,-619],[1161,437,335,410,-309,-620],[1498,437,349,404,-298,-611],[1849,437,349,396,-266,-597],[2200,437,367,388,-275,-585],[2569,437,366,387,-282,-584],[2937,437,351,391,-284,-590],[3290,437,332,398,-283,-601],[3624,437,312,404,-279,-611],[0,849,287,414,-273,-621],[289,849,257,422,-264,-631],[548,849,228,423,-254,-638],[778,849,213,426,-242,-646],[993,849,221,427,-222,-654],[1216,849,240,435,-218,-661],[1458,849,260,438,-215,-664],[1720,849,265,439,-202,-665],[1987,849,262,439,-190,-665],[2251,849,267,436,-182,-660],[2520,849,284,437,-178,-662],[2806,849,308,434,-177,-657],[3116,849,318,429,-168,-649],[3436,849,307,418,-154,-632],[3745,849,291,410,-150,-620],[0,1290,276,406,-150,-613],[278,1290,263,407,-150,-615],[543,1290,250,412,-150,-622],[795,1290,239,419,-150,-633],[1036,1290,231,424,-150,-641],[1269,1290,227,428,-150,-647],[1498,1290,221,428,-150,-648],[1721,1290,224,428,-150,-648],[1947,1290,231,427,-150,-646],[2180,1290,236,426,-150,-645],[2418,1290,236,425,-150,-643],[2656,1290,234,426,-150,-644],[2892,1290,232,426,-150,-645],[3126,1290,236,425,-150,-643],[3364,1290,236,424,-150,-641],[3602,1290,234,422,-150,-639],[3838,1290,235,419,-150,-634],[0,1720,236,416,-150,-629]],"bx":[3,8,12,16,20,25,30,35,38,42,45,49,51,50,45,39,33,26,20,16,14,14,15,15,20,29,39,46,51,53,58,59,55,51,50,52,57,60,61,63,65,66,66,67,68,69,69,69,69,69,69,67,67,67,70,73,76,78,80,83,85]},"slam":{"size":[4070,1455],"scale":0.56,"frames":[[0,0,236,353,-122,-626],[238,0,241,353,-130,-626],[481,0,243,353,-124,-626],[726,0,249,353,-116,-626],[977,0,286,354,-116,-627],[1265,0,283,355,-116,-629],[1550,0,305,356,-169,-630],[1857,0,258,357,-230,-631],[2117,0,303,357,-302,-632],[2422,0,358,359,-393,-634],[2782,0,388,360,-435,-636],[3172,0,379,362,-403,-636],[3553,0,305,363,-130,-636],[0,365,307,363,-134,-636],[309,365,307,363,-134,-636],[618,365,303,363,-136,-636],[923,365,303,361,-136,-633],[1228,365,335,361,-135,-636],[1565,365,333,359,-133,-629],[1900,365,361,359,-133,-632],[2263,365,360,357,-130,-626],[2625,365,363,357,-130,-627],[2990,365,359,355,-124,-622],[3351,365,372,355,-121,-624],[3725,365,345,355,-118,-625],[0,730,234,358,-202,-629],[236,730,303,358,-308,-632],[541,730,364,358,-409,-632],[907,730,384,361,-433,-636],[1293,730,384,362,-424,-636],[1679,730,338,362,-322,-636],[2019,730,307,363,-131,-636],[2328,730,304,363,-134,-636],[2634,730,304,363,-134,-636],[2940,730,303,363,-136,-636],[3245,730,302,361,-137,-633],[3549,730,332,360,-132,-634],[0,1095,332,358,-133,-628],[334,1095,351,357,-130,-628],[687,1095,351,356,-130,-625],[1040,1095,367,356,-130,-626],[1409,1095,366,355,-129,-623],[1777,1095,357,355,-119,-622],[2136,1095,360,356,-118,-624],[2498,1095,232,357,-118,-627],[2732,1095,230,357,-116,-628]]},"death4":{"size":[4067,1902],"scale":0.64,"frames":[[0,0,255,402,-277,-609],[257,0,264,402,-304,-609],[523,0,287,395,-341,-598],[812,0,310,371,-376,-560],[1124,0,333,361,-413,-545],[1459,0,366,357,-464,-538],[1827,0,377,354,-482,-534],[2206,0,377,353,-481,-532],[2585,0,374,354,-477,-534],[2961,0,371,357,-471,-537],[3334,0,366,360,-465,-542],[3702,0,365,362,-462,-545],[0,404,363,362,-459,-547],[365,404,362,363,-458,-548],[729,404,362,364,-458,-549],[1093,404,362,364,-458,-549],[1457,404,362,364,-458,-549],[1821,404,363,363,-459,-548],[2186,404,364,363,-461,-548],[2552,404,365,362,-463,-547],[2919,404,368,362,-467,-546],[3289,404,370,361,-470,-545],[3661,404,374,360,-477,-543],[0,770,379,358,-485,-541],[381,770,386,357,-496,-538],[769,770,395,354,-509,-534],[1166,770,407,348,-528,-525],[1575,770,423,339,-553,-510],[2000,770,438,328,-577,-492],[2440,770,451,315,-597,-470],[2893,770,455,303,-602,-452],[3350,770,459,303,-609,-451],[0,1130,463,304,-616,-454],[465,1130,466,304,-620,-454],[933,1130,469,304,-625,-454],[1404,1130,473,303,-631,-451],[1879,1130,479,299,-641,-446],[2360,1130,488,295,-654,-439],[2850,1130,500,291,-673,-433],[3352,1130,515,286,-697,-425],[0,1436,532,279,-724,-414],[534,1436,553,269,-756,-398],[1089,1436,575,250,-791,-367],[1666,1436,595,217,-823,-314],[2263,1436,599,197,-828,-284],[2864,1436,598,186,-827,-266],[3464,1436,597,181,-825,-258],[0,1717,611,181,-847,-258],[613,1717,618,183,-857,-261],[1233,1717,618,183,-858,-262],[1853,1717,618,183,-858,-262],[2473,1717,618,183,-858,-262]]},"deathc":{"size":[3889,795],"scale":0.64,"frames":[[0,0,314,336,-168,-507],[316,0,327,333,-183,-507],[645,0,331,332,-193,-507],[978,0,342,330,-212,-507],[1322,0,349,328,-226,-507],[1673,0,362,326,-243,-507],[2037,0,377,324,-260,-507],[2416,0,398,321,-283,-507],[2816,0,421,318,-310,-507],[3239,0,446,315,-340,-507],[0,338,486,302,-396,-490],[488,338,525,267,-450,-437],[1015,338,557,244,-493,-403],[1574,338,569,224,-502,-376],[2145,338,570,205,-500,-335],[2717,338,575,182,-500,-298],[3294,338,595,159,-527,-261],[0,642,609,150,-547,-244],[611,642,611,149,-550,-240],[1224,642,613,150,-553,-240],[1839,642,613,151,-553,-240],[2454,642,613,151,-553,-240]]}};
// Video frame numbers of the kept slam frames (the slam pack index -> frame of the source video; 24 fps).
const CHAIN_SLAM_VF = [37,39,41,43,45,47,49,51,53,55,57,59,61,62,63,64,65,66,67,68,69,70,71,74,77,80,83,84,86,88,90,92,94,95,96,97,98,99,100,101,102,103,106,109,112,115];
const chainAtlas = {};
const CHAIN_RENDER_SCALE = 0.64;         // size in the arena (original pixels -> screen pixels)
const CHAIN_WIDTH_STRETCH = 1.05;         // she is drawn 5% wider than the art (set to 1 for the original proportions)
const CHAIN_INTRO_SCALE = 0.64;          // 3-2-1 pose is drawn at full fighting size (no grow-in)
const CHAIN_FLOOR_Y = 535;               // same floor line Olly and the Zombie stand on
// Intro: 14 build-up frames, then a 15-frame chain-twirl loop that repeats until FIGHT.
const CHAIN_INTRO_FRAME_MS = 54;   // V11.85: was 45 - slowed 20% to match the slower shared countdown (121 frames x 54 ms = 6.5 s of the 7.2 s)
// V9.80: new 3-2-1 clip (121 frames), then she holds the standing pose to the end of the countdown. (Old build-up/loop constants removed.)
const CHAIN_INTRO_UNUSED = 0;   // each loop is about one countdown beat (1.5s)
const CHAIN_INTRO_GROW_MS = 500;         // she eases from the intro size to her normal fighting size at the very end of the countdown
const CHAIN_WALK_FRAME_MS = 56;   // V9.24: 15-frame walk loop
// Swipe pack: frames 0-5 = wind-up (chain lifts behind her), frames 6-11 = the low sweep.
const CHAIN_SWIPE_WINDUP_COUNT = 10, CHAIN_SWIPE_WINDUP_MS = 520;
const CHAIN_SWIPE_STRIKE_FIRST = 10;
const CHAIN_SWIPE_STRIKE_MS = [34, 34, 34, 34, 34, 34, 34, 34, 34, 34];   // ten frames, fast and fluid
const CHAIN_SWIPE_TOTAL_MS = CHAIN_SWIPE_STRIKE_MS.reduce((a, b) => a + b, 0);
const CHAIN_SWIPE_HIT_AT_MS = 136;       // the moment the mace sweeps across the floor in front of her
const CHAIN_SWIPE_DAMAGE = 10, CHAIN_SWIPE_RANGE = 300, CHAIN_SWIPE_PUSH = 34;
const CHAIN_STAND_OFF = 250;             // how far from Olly she likes to stand
const CHAIN_CHASE_SPEED = 170;           // quicker than the Zombie Goth (135)
const CHAIN_RECOVER_MS = 520;
// Death is a simple topple + fade until the dedicated death art is added.
// V9.24 Chain SLAM (replaces the old spin): she winds the chain overhead and slams it down TWICE.
// Slam 1 is only a warning (no damage). Slam 2 sends a wave of sparks across the floor in the direction she is facing.
// Jump over HER (land behind her) or stay in the air and it misses; stand in front of her on the ground and it hits.
const CHAIN_SLAM_MS = 24;                  // ms per source-video frame (the video is 24 fps; this plays it ~15% faster)
const CHAIN_SLAM_START_VF = 37;            // first kept video frame
const CHAIN_SLAM_LEAD_MS = 520;   // V9.37: she raises the chain for this long while the ring flashes twice; then the animation starts
const CHAIN_SLAM_WARN_AT_MS = CHAIN_SLAM_LEAD_MS + (64 - 37) * CHAIN_SLAM_MS;     // slam 1: shockwave toward Olly
const CHAIN_SLAM_HIT_AT_MS = CHAIN_SLAM_LEAD_MS + (97 - 37) * CHAIN_SLAM_MS;      // slam 2: shockwave the OTHER way
const CHAIN_SLAM_TOTAL_MS = CHAIN_SLAM_LEAD_MS + (118 - 37) * CHAIN_SLAM_MS;
// V11.85: in her slam picture BOTH chain hits land on the same side of her (behind her, as she faces Olly). So the picture is mirrored between the two slams (at the
// calm standing moment, video frame 78): slam one lands behind her, slam two lands in front. The damage waves follow the pictures: first behind, then in front.
const CHAIN_SLAM_FLIP_AT_MS = CHAIN_SLAM_LEAD_MS + (78 - 37) * CHAIN_SLAM_MS;
const CHAIN_SLAM_IMPACT_X = 60;   // how far out from her feet the chain lands (measured on the burst in the slam pictures), where the sparks now start
const CHAIN_SLAM_CLOSE_TO = 230, CHAIN_SLAM_GLIDE = 230;     // she closes to about a jump away while winding up
const CHAIN_WAVE_REACH = 780, CHAIN_WAVE_GROW_MS = 150, CHAIN_WAVE_MS = 460;
const CHAIN_SLAM_DAMAGE = 15, CHAIN_SLAM_PUSH = 40;
// Stun is EARNED: three hits in a row (a Heavy Attack counts as two) leave her dizzy, and Olly gets his punches back to punish it.
const CHAIN_STUN_HITS = 3, CHAIN_STUN_HIT_WINDOW_MS = 9500;   // V9.53: 9.5 s to land the hits (was 5.5 s): Olly's 5 s out-of-breath rest used to run the stun meter out before he could land the third hit
const CHAIN_STUN_FRAME_MS = 41,   // V9.31: stun lasts ~25% longer (2.5 s, was 2 s)
     CHAIN_STUN_FRAME_COUNT = 61, CHAIN_STUN_MS = CHAIN_STUN_FRAME_MS * CHAIN_STUN_FRAME_COUNT;
// Hurt reaction: she doubles over and straightens up. A normal punch plays the first 46 frames, a Heavy Attack plays all 61 frames more slowly.
const CHAIN_HURT_NORMAL_FRAMES = 46, CHAIN_HURT_NORMAL_MS = 1150, CHAIN_HURT_HEAVY_FRAMES = 61, CHAIN_HURT_HEAVY_MS = 1900;
let CHAIN_HARD = null;   // V9.94: Level 2's harder Chain Goth (see level2-config.js chainHard); null = Level 1 as tuned
function setChainHard(v) { CHAIN_HARD = v; }
// Frames where the mace touches the floor: [x, y] of the contact point, in animator pixels relative to her feet (negative x = toward Olly; measured from where the chain lies on the floor in your frames).
// A little cream spark burst is drawn on those frames so the chain feels like it really hits the ground.
const CHAIN_CONTACTS = {
    intro: {},   // V9.80: the new 3-2-1 clip has its own sparks baked in: no extra sparks are drawn on top
    swipe: { 14: [-325, -30] }
};
const CHAIN_SPARK_MS = 230;
// V11.84: the two frames of the 3-2-1 clip where the mace lands on the floor (the big yellow flashes, frames 63 and 95 of 121). Each gets a thud.
// This is separate from CHAIN_CONTACTS on purpose: that table also draws spark trails between its frames, which we do not want here.
const CHAIN_INTRO_THUD_FRAMES = [63, 95];
// V9.52: Chain Goth's death is now ONE clean clip (sheet 'death4', 52 frames = source clip frames 38-140, every 2nd):
//   her normal hurt flinch -> short cross-fade -> she staggers, drops to her knees, droops, puts her hands down, slumps and lies flat.
//   Frames are drawn at her fight size (k = 1). Speed is about 1.5x the clip; the topple is quicker (gravity), the settle slower.
const CHAIN_DEATH_SRC = [38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 62, 64, 66, 68, 70, 72, 74, 76, 78, 80, 82, 84, 86, 88, 90, 92, 94, 96, 98, 100, 102, 104, 106, 108, 110, 112, 114, 116, 118, 120, 122, 124, 126, 128, 130, 132, 134, 136, 138, 140];   // which source-clip frame each sheet frame is
const CHAIN_DEATH_KNEES_SRC = 46, CHAIN_DEATH_IMPACT_SRC = 128;
const CHAIN_DEATH_FADE_MS = 220;
const CHAIN_DEATH_SEQ = (() => {
    const seq = []; let t = 0, impactAt = 0, kneesAt = 0;
    for (let i = 0; i <= 20; i++) { seq.push({ name: 'hurt', index: i, t, k: 1 }); t += 30; }       // 0.63 s: the hit
    const fadeAt = t, fadeFrom = seq.length - 1;
    CHAIN_DEATH_SRC.forEach((src, n) => {
        if (src >= CHAIN_DEATH_KNEES_SRC && !kneesAt) kneesAt = t;
        if (src >= CHAIN_DEATH_IMPACT_SRC && !impactAt) impactAt = t;
        seq.push({ name: 'death4', index: n, t, k: n <= 4 ? 1 - .025 * n : .9 - (n - 4) * .0008 });   // V9.80: she visibly shrank (1.0 -> .68). Now 1.0 standing -> .9 -> .86 lying flat   // V9.53: she shrinks as she goes down (the clip's camera gets closer): 1.0 standing -> .8 kneeling -> .68 lying flat
        t += src < 100 ? 56 : src < CHAIN_DEATH_IMPACT_SRC ? 46 : src < 136 ? 52 : 80;
    });
    return { seq, total: t, fadeAt, fadeFrom, impactAt, kneesAt };
})();
const CHAIN_DEATH_FALL_MS = CHAIN_DEATH_SEQ.total, CHAIN_DEATH_HOLD_MS = 1300;

let chainLastGood = null;
function clearChainLastGood() { chainLastGood = null; }
function drawChainAtlasFrame(c, pack, index, x, floorY, face, renderScale = CHAIN_RENDER_SCALE, alpha = 1, rotation = 0, offsetX = 0) {
    // Never let her vanish: a bad index is clamped, and if an atlas is not ready we show the last frame that did draw.
    let usePack = pack, useIndex = index;
    const n = usePack?.frames?.length || 0;
    if (n) useIndex = Number.isFinite(useIndex) ? Math.max(0, Math.min(n - 1, Math.floor(useIndex))) : 0;
    // V10.37: a pack flagged needsDespill (see PAT_DESPILL) isn't "ready" just because its raw image
    // downloaded - until pack.bmp exists, the only source to draw from is the raw, un-keyed image,
    // which is exactly the green-spill sprite we're trying not to show. Treat that the same as not
    // ready yet and hold the last good frame instead.
    const notReady = !usePack?.img || !usePack.img.complete || !usePack.img.naturalWidth || !usePack.frames?.[useIndex] || (usePack.needsDespill && !usePack.bmp);
    if (notReady) {
        if (!chainLastGood) return;
        usePack = chainLastGood.pack; useIndex = chainLastGood.index;
    } else chainLastGood = { pack: usePack, index: useIndex };
    pack = usePack; index = useIndex;
    const img = pack.bmp || pack.img;   // decoded ImageBitmap once ready
    const f = pack.frames[index];
    const rs = renderScale;
    const k = rs / pack.scale;          // 1 when drawn at the pack's own size = no resampling = crisp
    const snap = Math.abs(k - 1) < 0.001;
    // V10.58: per Scarlett - a "purple line" keeps showing up along the edge of her sprite on more than
    // one clip now (first the 3-2-1 intro, now the sword/vanish-strike swing too), even after the frame
    // data itself was checked pixel-by-pixel and came back clean. Every one of her clips is packed as many
    // frames tightly side-by-side on one big atlas sheet with no padding between them, and drawImage below
    // scales a sub-rectangle of that sheet with smoothing on - at non-1:1 scale, GPU-accelerated canvas
    // filtering can sample a sliver of the NEXT frame packed right next to this one, which is exactly a
    // thin stray line in whatever colour that neighbour happens to be (here, purple). The real fix is to
    // stop sampling the shared sheet directly for the final scaled draw: first copy just this one frame,
    // 1:1 with no scaling, onto its own small canvas (nothing else exists at its edges to bleed in from),
    // cached per frame so this copy only happens once per frame ever actually used, then do the scaled
    // draw from THAT isolated canvas instead of the shared sheet.
    if (!pack._frameCache) pack._frameCache = {};
    let fcv = pack._frameCache[index];
    if (!fcv) {
        fcv = document.createElement('canvas');
        fcv.width = f[2]; fcv.height = f[3];
        const fctx = fcv.getContext('2d');
        fctx.imageSmoothingEnabled = false;   // exact 1:1 pixel copy - no scaling happening here, nothing to smooth
        fctx.drawImage(img, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
        pack._frameCache[index] = fcv;
    }
    c.save();
    c.globalAlpha = alpha;
    c.translate(Math.round(x + offsetX), floorY);
    if (rotation)
        c.rotate(rotation);
    c.scale((face === 'left' ? 1 : -1) * CHAIN_WIDTH_STRETCH, 1);   // art is authored facing left
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    if (snap)
        c.drawImage(fcv, 0, 0, f[2], f[3], Math.round(f[4] * rs), Math.round(f[5] * rs), f[2], f[3]);
    else
        c.drawImage(fcv, 0, 0, f[2], f[3], f[4] * rs, f[5] * rs, f[2] * k, f[3] * k);
    c.restore();
}

export function createChainGothFight(S) {
    const { CHAIN_FLOOR_Y, COMBAT_W, applyZombieDamage, discover, endCombat, isChainFight, queueRingTutorial, ui, updateChainStunMeter } = S;
    let chainDeathFace = 'left';
    // V11.99: HER BRAIN. She used to go through a fixed list (swipe, swipe, slam). Now she reads Olly:
    //  - he keeps his distance or stands still: the slam, whose shockwaves reach right across the floor;
    //  - he stays close or keeps punching: the swipe. Never two slams in a row, never more than three swipes;
    //  - he rolls the moment he sees the ring: she sometimes holds the chain back a beat longer (the ring stretches with it);
    //  - she steps after him while she swings the chain back, so strolling out of range no longer works;
    //  - she rests less while he is out of breath or she is under half health.
    let swipeHold = 0, swipesSinceSlam = 0;
    const SWIPE_STEP = 130, SLAM_FROM = 560;
    // V12.16: SHE FIGHTS AT CHAIN'S LENGTH. A chain is no use to her nose to nose, so if Olly crowds her (or gets two punches in) she turns her back, walks off
    // to her own best distance, turns round and swings. Her back is his chance to hit her. And if he runs AT her, she starts the swing early, so he runs into it.
    let walkOff = null, walkOffAt = -1e9;   // walkOff = { dir, to, until } while she is walking away
    const LENGTH = 300, WALK_OFF_MS = 1100;
    function wantsRoom(distance, nowMs) {
        if (distance > 215 || nowMs - walkOffAt < 4200) return false;
        if (S.olly.nearFor() < 1100 && S.olly.punches(2200) < 2) return false;
        const away = S.player.x < S.zombieCombatX ? 1 : -1, dir = Math.abs((away > 0 ? COMBAT_W - 170 : 170) - S.zombieCombatX) > 110 ? away : 0;
        if (!dir) { walkOffAt = nowMs; return false; }   // her back is to the wall: she fights from there
        walkOffAt = nowMs; walkOff = { dir, until: nowMs + WALK_OFF_MS };
        S.zombieCombatState = 'chase'; S.zombieCombatStateStart = nowMs; S.zombieCombatWalkIndex = 0;
        return true;
    }
    const restMul = () => (S.olly.tired() ? .65 : S.combatHp <= (S.target?.maxHp || 100) / 2 ? .8 : 1);
    function pickChainAttack() {
        if (!S.chainPatternStep) return 'swipe';   // she always opens with a swipe, so the slam is never the first thing he sees
        if (!swipesSinceSlam) return 'swipe';
        if (swipesSinceSlam >= 3) return 'slam';
        const o = S.olly, gap = Math.abs(S.player.x - S.zombieCombatX);
        const slamLove = CHAIN_HARD ? 1.6 : 1;     // Levels 2 and 3 slammed more often than Level 1; they still do
        return o.choose({
            swipe: 3 + (gap < 220 ? 1 : 0) + (o.punches(2500) >= 2 ? 1.5 : 0) + (o.jumps(5000) >= 2 ? 1 : 0),
            slam: ((swipesSinceSlam >= 2 ? 2.5 : 1) + (o.stillFor() > 1400 ? 2 : 0) + (gap > 360 ? 3 : 0) + (o.dodges(6000) >= 2 ? 1.5 : 0)) * slamLove
        });
    }
    let chainFollowUp = false;   // V9.94: Level 2's follow-up swipe already used this attack
    // V10.71: one wind-up length used by the animation, the red ring AND the hit timing (they used to
    // disagree on Level 2, so the ring never finished flashing). The Level 2 follow-up swipe gets a
    // longer, fair wind-up: Olly's dodge takes 0.6s to recover, and the old follow-up arrived ~0.86s
    // after his first dodge, leaving a near-impossible gap to dodge again.
    const CHAIN_FOLLOWUP_WINDUP_MS = 950;
    const swipeWindupMs = () => chainFollowUp ? CHAIN_FOLLOWUP_WINDUP_MS : CHAIN_SWIPE_WINDUP_MS * (CHAIN_HARD?.windup || 1) + swipeHold;   // V11.99: + how long she holds the chain back this time
    let chainSlamFace = 'left', chainSlamWarned = false, chainSlamWaveHit = 0;
    function getChainCombatFrame(nowMs) {
        const elapsed = Math.max(0, nowMs - S.zombieCombatStateStart);
        const walkFrames = chainAtlas.walk?.frames?.length || 1;
        if (S.zombieCombatState === 'intro') {
            // V9.80: the 3-2-1 is the new clip (121 frames: she stands, swings the chain overhead, slams it down twice, stands ready). It plays once and then holds its last (standing) pose until FIGHT.
            const index = Math.min((chainAtlas.intro?.frames?.length || 1) - 1, Math.floor(elapsed / CHAIN_INTRO_FRAME_MS));
            return { pack: chainAtlas.intro, index, scale: CHAIN_RENDER_SCALE };
        }
        if (S.zombieCombatState === 'chase' || S.zombieCombatState === 'recover') {
            const index = Math.floor(Math.max(0, S.zombieCombatWalkIndex) / CHAIN_WALK_FRAME_MS) % walkFrames;
            return { pack: chainAtlas.walk, index, scale: CHAIN_RENDER_SCALE };
        }
        if (S.zombieCombatState === 'windup') {
            const p = Math.min(.999, elapsed / swipeWindupMs());
            return { pack: chainAtlas.swipe, index: Math.floor(p * CHAIN_SWIPE_WINDUP_COUNT), scale: CHAIN_RENDER_SCALE };
        }
        if (S.zombieCombatState === 'slam') {
            const vf = CHAIN_SLAM_START_VF + Math.max(0, elapsed - CHAIN_SLAM_LEAD_MS) / CHAIN_SLAM_MS;
            let i = 0;
            for (let k = 0; k < CHAIN_SLAM_VF.length; k++) if (CHAIN_SLAM_VF[k] <= vf) i = k;
            return { pack: chainAtlas.slam, index: i, scale: CHAIN_RENDER_SCALE };
        }
        if (S.zombieCombatState === 'stun') {
            const i = Math.min(CHAIN_STUN_FRAME_COUNT - 1, Math.floor(elapsed / CHAIN_STUN_FRAME_MS));
            return { pack: chainAtlas.stun, index: i, scale: CHAIN_RENDER_SCALE };
        }
        if (S.zombieCombatState === 'hit') {
            const total = Math.max(1, S.zombieHitStaggerUntil - S.zombieHitReactionStart);
            const count = S.chainHurtHeavy ? CHAIN_HURT_HEAVY_FRAMES : CHAIN_HURT_NORMAL_FRAMES;
            const p = Math.max(0, Math.min(.999, (nowMs - S.zombieHitReactionStart) / total));
            return { pack: chainAtlas.hurt, index: Math.min(count - 1, Math.floor(p * count)), scale: CHAIN_RENDER_SCALE };
        }
        if (S.zombieCombatState === 'swipe') {
            let acc = 0;
            let index = CHAIN_SWIPE_STRIKE_FIRST + CHAIN_SWIPE_STRIKE_MS.length - 1;
            for (let i = 0; i < CHAIN_SWIPE_STRIKE_MS.length; i++) {
                acc += CHAIN_SWIPE_STRIKE_MS[i];
                if (elapsed < acc) {
                    index = CHAIN_SWIPE_STRIKE_FIRST + i;
                    break;
                }
            }
            return { pack: chainAtlas.swipe, index, scale: CHAIN_RENDER_SCALE };
        }
        if (S.zombieCombatState === 'death') {
            const seq = CHAIN_DEATH_SEQ.seq;   // V9.46: see CHAIN_DEATH_SEQ
            const pos = Math.max(0, nowMs - S.zombieCombatStateStart);
            let i = 0;
            while (i + 1 < seq.length && seq[i + 1].t <= pos) i++;
            const e = seq[i], out = { pack: chainAtlas[e.name], index: e.index, scale: CHAIN_RENDER_SCALE * e.k };
            const sinceFade = pos - CHAIN_DEATH_SEQ.fadeAt;   // cross-fade: the last hunched frame dissolves into the first kneeling frame
            if (sinceFade >= 0 && sinceFade < CHAIN_DEATH_FADE_MS) {
                const m = sinceFade / CHAIN_DEATH_FADE_MS, hv = seq[CHAIN_DEATH_SEQ.fadeFrom];
                out.under = { pack: chainAtlas[hv.name], index: hv.index, scale: CHAIN_RENDER_SCALE * hv.k }; out.mix = m;
                out.scale = CHAIN_RENDER_SCALE * (1 + (e.k - 1) * m);
            }
            else if (i + 1 < seq.length) {   // V9.50: between two frames, blend into the next one so the fall is continuous movement instead of a few poses
                const nx = seq[i + 1], span = Math.max(1, nx.t - e.t);
                out.nxt = { pack: chainAtlas[nx.name], index: nx.index, scale: CHAIN_RENDER_SCALE * nx.k, mix: Math.max(0, Math.min(1, (pos - e.t) / span)) };
            }
            return out;
        }
        // ready uses the neutral standing pose.
        return { pack: chainAtlas.swipe, index: 0, scale: CHAIN_RENDER_SCALE };
    }

    // Yellow danger zone in front of her (she is about to slam) + the spark wave itself.
    // Two shockwaves: the first runs toward Olly's side, the second runs the OTHER way (so standing behind her is no safer). Only jumping avoids them.
    function drawChainSlamFloor(c, x, face, t, nowMs) {
        const aimDir = face === 'left' ? -1 : 1;
        const y = CHAIN_FLOOR_Y + 12;
        const mkStrip = (x0, dir) => (len, fillA, rim) => {   // a flat, soft-edged strip on the floor from her feet out to 'len'
            if (len < 4) return;
            c.save();
            c.translate(x0 + dir * len / 2, y);
            c.scale(1, .2);
            const g = c.createRadialGradient(0, 0, len * .08, 0, 0, len / 2);
            g.addColorStop(0, `rgba(255,226,90,${fillA})`);
            g.addColorStop(.7, `rgba(255,214,60,${fillA * .75})`);
            g.addColorStop(1, 'rgba(255,214,60,0)');
            c.fillStyle = g;
            c.beginPath(); c.ellipse(0, 0, len / 2, 150, 0, 0, Math.PI * 2); c.fill();
            if (rim > 0) { c.lineWidth = 6; c.strokeStyle = `rgba(255,225,110,${rim})`; c.beginPath(); c.ellipse(0, 0, len / 2 - 3, 147, 0, 0, Math.PI * 2); c.stroke(); }
            c.restore();
        };
        if (t < CHAIN_SLAM_WARN_AT_MS) {   // the warning: the danger strips (both ways) flash twice with the ring, then vanish
            const fl = ringFlashAlpha(t / CHAIN_SLAM_WARN_AT_MS, CHAIN_SLAM_WARN_AT_MS);
            if (fl > .03) { mkStrip(x + aimDir * 30, aimDir)(CHAIN_WAVE_REACH, .34 * fl, .8 * fl); mkStrip(x - aimDir * 30, -aimDir)(CHAIN_WAVE_REACH, .34 * fl, .8 * fl); }
        }
        const wave = (dir, waveT) => {
            if (waveT < 0 || waveT >= CHAIN_WAVE_MS) return;
            const x0 = x + dir * CHAIN_SLAM_IMPACT_X, strip = mkStrip(x0, dir);   // V11.85: starts where the chain lands, not at her feet
            const grow = Math.min(1, waveT / CHAIN_WAVE_GROW_MS);
            const reach = CHAIN_WAVE_REACH * (1 - Math.pow(1 - grow, 2));
            const fade = Math.max(0, 1 - Math.max(0, waveT - CHAIN_WAVE_GROW_MS) / (CHAIN_WAVE_MS - CHAIN_WAVE_GROW_MS));
            c.save();
            c.globalAlpha = fade;
            strip(reach, .26, .8);
            // bright leading edge
            c.save(); c.translate(x0 + dir * reach, y); c.scale(1, .2);
            const gl = c.createRadialGradient(0, 0, 0, 0, 0, 150);
            gl.addColorStop(0, 'rgba(255,255,220,.95)'); gl.addColorStop(1, 'rgba(235,255,110,0)');
            c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 150, 0, Math.PI * 2); c.fill(); c.restore();
            // V9.30: far more dramatic flying sparks: streaks that fly up in arcs, hot white cores, orange embers, plus a burst at her feet
            // (deterministic scatter so they do not shimmer randomly)
            c.globalCompositeOperation = 'lighter';
            c.lineCap = 'round';
            for (let k = 0; k < 170; k++) {
                const u = (Math.sin(k * 91.7) * .5 + .5), v = (Math.sin(k * 37.3 + 1.7) * .5 + .5), w2 = (Math.sin(k * 12.9 + .4) * .5 + .5), z = (Math.sin(k * 5.3 + 2.2) * .5 + .5);
                const life = Math.min(1, waveT / (320 + 260 * w2));
                const px = x0 + dir * (u * reach) + dir * 40 * life;
                const peak = 40 + 190 * w2 * w2 + 40 * z;
                const lift = 4 * life * (1 - life) * peak;
                const py = y + (v - .5) * 30 - lift;
                const prevLife = Math.max(0, life - .09);
                const ppx = x0 + dir * (u * reach) + dir * 40 * prevLife;
                const ppy = y + (v - .5) * 30 - 4 * prevLife * (1 - prevLife) * peak;
                const a = Math.max(0, 1 - life * .85);
                const hot = k % 4 === 0;
                c.strokeStyle = hot ? `rgba(255,255,235,${a})` : (k % 2 ? `rgba(255,224,90,${a})` : `rgba(255,150,40,${a})`);
                c.lineWidth = hot ? 4.5 : 2.5 + 2 * w2;
                c.beginPath(); c.moveTo(ppx, ppy); c.lineTo(px, py); c.stroke();
                if (w2 > .55) { c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(px, py, 2.5 + 3 * w2, 0, Math.PI * 2); c.fill(); }
            }
            // burst fountain right where the chain hit the floor
            if (waveT < 420) {
                const bp = waveT / 420;
                for (let k = 0; k < 40; k++) {
                    const ang = -Math.PI / 2 + (Math.sin(k * 17.1) * .5) * 2.1 + dir * .45;
                    const sp = 120 + 260 * (Math.sin(k * 8.7) * .5 + .5);
                    const bx = x0 + Math.cos(ang) * sp * bp, by = y + Math.sin(ang) * sp * bp + 520 * bp * bp * .35;
                    c.strokeStyle = `rgba(255,${200 + (k % 3) * 20},90,${1 - bp})`; c.lineWidth = 3.5;
                    c.beginPath(); c.moveTo(bx - Math.cos(ang) * 14, by - Math.sin(ang) * 14); c.lineTo(bx, by); c.stroke();
                }
                const fl = c.createRadialGradient(x0, y - 20, 0, x0, y - 20, 170);
                fl.addColorStop(0, `rgba(255,255,230,${.9 * (1 - bp)})`); fl.addColorStop(1, 'rgba(255,200,60,0)');
                c.fillStyle = fl; c.beginPath(); c.arc(x0, y - 20, 170, 0, Math.PI * 2); c.fill();
            }
            c.globalCompositeOperation = 'source-over';
            c.restore();
        };
        wave(aimDir, t - CHAIN_SLAM_WARN_AT_MS);   // V11.92: slam one lands on Olly's side (she is drawn mirrored until CHAIN_SLAM_FLIP_AT_MS), as Scarlett asked
        wave(-aimDir, t - CHAIN_SLAM_HIT_AT_MS);    // slam two lands on the other side
    }

    function drawChainCombat(c, enemyX, enemyY, nowMs) {
        const frame = getChainCombatFrame(nowMs);
        if (S.zombieCombatState !== 'death') chainDeathFace = S.enemyLeaving ? (S.enemyLeaving.dir < 0 ? 'left' : 'right') : walkOff && S.zombieCombatState === 'chase' ? (walkOff.dir < 0 ? 'left' : 'right') : (S.player.x < enemyX ? 'left' : 'right');
        const face = S.zombieCombatState === 'slam' ? chainSlamFace : chainDeathFace;   // she keeps facing the way she started the slam
        let offsetX = 0;
        const hurtBx = frame.pack === chainAtlas.hurt ? (chainAtlas.hurt.bx?.[frame.index] || 0) : 0;
        // Plant her feet: the hurt art drifts backwards, so cancel that drift (the game already shoves her back a little).
        offsetX -= hurtBx * frame.scale * (face === 'left' ? 1 : -1);
        let rotation = 0;
        let alpha = 1;

        if (S.zombieCombatState === 'hit') {
            const total = S.zombieHitStaggerUntil - S.zombieHitReactionStart || 1;
            const p = Math.max(0, Math.min(1, (nowMs - S.zombieHitReactionStart) / total));
            const ease = 1 - Math.pow(1 - p, 2);
            offsetX -= S.zombieHitDirection * S.zombieHitStrength * (1 - ease);   // V11.66: minus, as for Zombie Goth: the knockback distance is already applied to her position
            alpha = 1;   // V11.66: no hit flash (was .72 for 115 ms)
        } else if (S.zombieCombatState === 'slam' || S.zombieCombatState === 'stun') {
            alpha = 1;   // V11.66: no hit flash (was .72 for 115 ms)
        } else if (S.zombieCombatState === 'death') {
            const t = Math.max(0, nowMs - S.zombieCombatStateStart);
            const fadeStart = CHAIN_DEATH_FALL_MS + CHAIN_DEATH_HOLD_MS * .55;
            alpha = t < fadeStart ? 1 : Math.max(0, 1 - (t - fadeStart) / (CHAIN_DEATH_HOLD_MS * .45));
        }

        // Soft floor shadow so she sits on the ground like Olly does.
        if (S.zombieCombatState !== 'death') {
            c.save();
            c.fillStyle = SH(.28);
            c.beginPath();
            c.ellipse(enemyX + offsetX, CHAIN_FLOOR_Y + 6, 66 * (frame.scale / CHAIN_RENDER_SCALE), 11, 0, 0, Math.PI * 2);
            c.fill();
            c.restore();
        }

        // Warning rings on the floor: red = swipe (dodge), yellow = slam (jump OVER her).
        if (S.zombieCombatState === 'slam') {
            const st = nowMs - S.zombieCombatStateStart;
            if (st < CHAIN_SLAM_WARN_AT_MS)
                drawAttackRing(c, enemyX, CHAIN_FLOOR_Y + 8, 300, 'yellow', Math.min(1, st / CHAIN_SLAM_WARN_AT_MS), false, nowMs, CHAIN_SLAM_WARN_AT_MS);
            drawChainSlamFloor(c, enemyX, face, st, nowMs);
        } else if (S.zombieCombatState === 'windup' && S.zombieCombatAttackType === 'swipe') {
            drawAttackRing(c, enemyX, CHAIN_FLOOR_Y + 8, CHAIN_SWIPE_RANGE, 'red', Math.min(1, (nowMs - S.zombieCombatStateStart) / swipeWindupMs()), false, nowMs, swipeWindupMs());
        } else if (S.zombieCombatState === 'swipe') {
            drawAttackRing(c, enemyX, CHAIN_FLOOR_Y + 8, CHAIN_SWIPE_RANGE, 'red', 1, true, nowMs);
        }

        // V9.28: the walk art was drawn facing RIGHT (every other chain animation faces left), so flip it or she walks backwards.
        const slamMirrored = S.zombieCombatState === 'slam' && (nowMs - S.zombieCombatStateStart) < CHAIN_SLAM_FLIP_AT_MS;   // V11.92: the FIRST chain hit is the one that is mirrored now, so it lands on Olly's side
        const drawFace = slamMirrored ? (face === 'left' ? 'right' : 'left') : face;   // V9.30: the walk art now natively faces left like the rest of her animations
        const slamGlow = false;   // V9.80: no yellow glow around her whole body any more: the warning is only the floor ring + danger strips
        if (slamGlow) {   // the yellow "ghost": she glows yellow while the slam is coming
            c.save(); c.shadowColor = 'rgba(255,214,60,1)'; c.shadowBlur = 34 + (prefOn('calm') ? 0 : 12 * Math.sin(nowMs / 70));
        }
        let deathBounce = 0;   // V9.46: she hits the floor with weight: a small bounce, then still
        if (S.zombieCombatState === 'death') { const bt = nowMs - S.zombieCombatStateStart - CHAIN_DEATH_SEQ.impactAt; if (bt > 0 && bt < 300) deathBounce = -16 * Math.sin(Math.PI * bt / 300) * (1 - bt / 300); }
        if (frame.under) drawChainAtlasFrame(c, frame.under.pack, frame.under.index, enemyX, CHAIN_FLOOR_Y, drawFace, frame.under.scale, alpha * (1 - frame.mix * .6), rotation, offsetX);
        drawChainAtlasFrame(c, frame.pack, frame.index, enemyX, CHAIN_FLOOR_Y + deathBounce, drawFace, frame.scale, alpha * (frame.under ? frame.mix : 1), rotation, offsetX);
        if (frame.nxt && frame.nxt.mix > .02) drawChainAtlasFrame(c, frame.nxt.pack, frame.nxt.index, enemyX, CHAIN_FLOOR_Y + deathBounce, drawFace, frame.nxt.scale, alpha * frame.nxt.mix, rotation, offsetX);
        if (slamGlow) c.restore();
        updateChainStunMeter(nowMs);

        // Stun feedback: a clear label over her head while she is stunned, and 1-2 pips while a stun is building.
        if (S.zombieCombatState === 'stun') {
            const t = nowMs - S.zombieCombatStateStart;
            const bob = Math.sin(nowMs / 140) * 4;
            const fade = Math.min(1, (CHAIN_STUN_MS - t) / 260, t / 120 + .3);
            c.save();
            c.globalAlpha = Math.max(0, fade);
            c.textAlign = 'center';
            c.fillStyle = '#ffe27a';
            c.font = '900 26px system-ui';   // V9.80: no 'ENEMY STUNNED' words - just the stars (no other move prints text)
            for (let i = 0; i < 3; i++) {
                const a = nowMs / 260 + i * 2.1;
                c.fillText('★', enemyX + Math.cos(a) * 46, CHAIN_FLOOR_Y - 360 + Math.sin(a) * 9 + bob);
            }
            c.restore();
        }

        // Ground-contact sparks (see CHAIN_CONTACTS). A spark fires for every contact frame that was passed since the last drawn frame,
        // so slow computers that skip animation frames still see every impact.
        const packName = frame.pack === chainAtlas.intro ? 'intro' : (frame.pack === chainAtlas.swipe ? 'swipe' : '');
        const dirSign = face === 'left' ? 1 : -1;
        if (packName) {
            const table = CHAIN_CONTACTS[packName] || {};
            const same = S.chainLastPack === packName;
            const prev = same ? S.chainLastIndex : -1;
            const cur = frame.index;
            for (const key of Object.keys(table)) {
                const fi = Number(key);
                let hit;
                if (!same) hit = fi === cur;
                else if (cur >= prev) hit = fi > prev && fi <= cur;
                else hit = fi > prev || fi <= cur;          // the intro loop wrapped round
                if (hit && !(same && cur === prev)) {
                    const pt = table[key];
                    S.chainSparks.push({ t: nowMs, x: enemyX + offsetX + dirSign * pt[0] * frame.scale * CHAIN_WIDTH_STRETCH, y: CHAIN_FLOOR_Y + pt[1] * frame.scale });
                }
            }
        }
        // V9.37: while the chain swings between its two ground contacts in the 3-2-1, it DRAGS along the floor: a line of sparks between the two bursts
        if (packName === 'intro') {
            const table = CHAIN_CONTACTS.intro, keys = Object.keys(table).map(Number).sort((u, v) => u - v), cur = frame.index;
            if (keys.length > 1 && cur > keys[0] && cur <= keys[keys.length - 1]) {
                let i0 = 0; for (let i = 0; i < keys.length - 1; i++) if (keys[i] <= cur) i0 = i;
                const k0 = keys[i0], k1 = keys[i0 + 1], u = Math.max(0, Math.min(1, (cur - k0) / (k1 - k0)));
                const x0l = table[k0][0], x1l = table[k1][0], tipL = x0l + (x1l - x0l) * u;
                const wx = lx => enemyX + offsetX + dirSign * lx * frame.scale * CHAIN_WIDTH_STRETCH;
                c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
                const N = 22;
                for (let j = 0; j < N; j++) {
                    const q = j / (N - 1), lx = x0l + (tipL - x0l) * q;      // from the contact it left, up to the chain's current position
                    const ph = Math.sin(nowMs / 37 + j * 12.9) * .5 + .5, ph2 = Math.sin(nowMs / 53 + j * 7.3) * .5 + .5;
                    const al = (.25 + .65 * q) * (.55 + .45 * ph);
                    const px = wx(lx), py = CHAIN_FLOOR_Y - 33 * frame.scale + (ph2 - .5) * 7;
                    const len = 5 + 14 * ph * (.4 + q), up = 3 + 16 * ph2 * (.3 + q);
                    c.strokeStyle = j % 3 === 0 ? `rgba(255,248,220,${al})` : `rgba(255,201,94,${al})`; c.lineWidth = j % 3 === 0 ? 3.2 : 2.2;
                    c.beginPath(); c.moveTo(px, py); c.lineTo(px - dirSign * (x1l >= x0l ? -1 : 1) * len * .6, py - up); c.stroke();
                }
                c.restore();
            }
        }
        // V11.84: a thud for every floor hit in the 3-2-1. Same "was this frame passed since the last drawn one?" test as the sparks above, so a slow computer that skips frames still hears both.
        if (packName === 'intro') {
            const same = S.chainLastPack === 'intro', prev = same ? S.chainLastIndex : -1, cur = frame.index;
            for (const f of CHAIN_INTRO_THUD_FRAMES) if (cur !== prev && (same ? (f > prev && f <= cur) : f === cur)) playChainThud(1);
        }
        S.chainLastPack = packName;
        S.chainLastIndex = frame.index;
        S.chainSparks = S.chainSparks.filter(sp => nowMs - sp.t < CHAIN_SPARK_MS);
        for (const sp of S.chainSparks) {
            const p = (nowMs - sp.t) / CHAIN_SPARK_MS;
            c.save();
            c.globalAlpha = Math.max(0, 1 - p);
            c.lineCap = 'round';
            for (let i = 0; i < 9; i++) {
                const a = -Math.PI * (0.08 + 0.84 * (i / 8)) + Math.sin(i * 12.9) * .12;   // fan upward from the floor
                const r1 = 6 + p * 14, r2 = 16 + p * 46 + (i % 3) * 7;
                c.strokeStyle = i % 2 ? '#fff0b8' : '#ffc95e';
                c.lineWidth = i % 3 === 0 ? 4 : 2.5;
                c.beginPath();
                c.moveTo(sp.x + Math.cos(a) * r1, sp.y + Math.sin(a) * r1 * .8);
                c.lineTo(sp.x + Math.cos(a) * r2, sp.y + Math.sin(a) * r2 * .8);
                c.stroke();
            }
            c.fillStyle = '#fffbe6';
            c.beginPath();
            c.arc(sp.x, sp.y, Math.max(0, 9 * (1 - p)), 0, Math.PI * 2);
            c.fill();
            c.restore();
        }

        // Impact sparks, same as the Zombie hit reaction.
        if (S.zombieCombatState === 'hit') {
            const elapsed = nowMs - S.zombieHitReactionStart;
            if (elapsed < 240) {
                const p = elapsed / 240;
                const burstX = enemyX - S.zombieHitDirection * 18;
                const burstY = enemyY - 150;
                c.save();
                c.globalAlpha = Math.max(0, 1 - p);
                c.strokeStyle = '#c8f08a';
                c.lineWidth = 4;
                for (let i = 0; i < 6; i++) {
                    const a = (Math.PI * 2 * i) / 6 + .25;
                    const r1 = 8 + p * 5;
                    const r2 = 20 + p * 28;
                    c.beginPath();
                    c.moveTo(burstX + Math.cos(a) * r1, burstY + Math.sin(a) * r1);
                    c.lineTo(burstX + Math.cos(a) * r2, burstY + Math.sin(a) * r2);
                    c.stroke();
                }
                c.restore();
            }
        }
    }

    function triggerChainDeath(nowMs) {
        if (!isChainFight() || S.zombieDeathStarted)
            return;
        S.zombieDeathStarted = true;
        playSfx('zombie-death', .9, .85);   // her groan, pitched lower (no grunts of her own yet)
        playSfx('chain-drop', 1);
        setTimeout(() => { if (S.mode === 'combat' && S.zombieDeathStarted) { playSfx('olly-thud', .4, .9); kickShake(3, 160); } }, CHAIN_DEATH_SEQ.kneesAt);   // a small thud as her knees hit
        setTimeout(() => { if (S.mode === 'combat' && S.zombieDeathStarted) { playSfx('olly-thud', .8, .7); kickShake(9, 300); } }, CHAIN_DEATH_SEQ.impactAt);   // the thud and a shake as she hits the floor
        setTimeout(() => { if (S.mode === 'combat' && S.zombieDeathStarted) playSfx('chain-clatter', .9); }, CHAIN_DEATH_SEQ.impactAt + 220);   // her chain falls and clatters as she hits the floor
        S.zombieDeathEndAt = nowMs + CHAIN_DEATH_FALL_MS + CHAIN_DEATH_HOLD_MS;
        S.zombieCombatState = 'death';
        S.zombieCombatStateStart = nowMs;
        S.zombieCombatAttackHit = true;
        S.enemyAttackPhase = 'death';
        S.zombieCombatNextDecision = Infinity;
        ui.combatStatus.textContent = '💀 CHAIN GOTH DEFEATED.';
    }

    function startChainStun(nowMs) {
        S.chainStunHits = 0;
        S.zombieCombatState = 'stun';
        S.zombieCombatStateStart = nowMs;
        S.zombieCombatAttackHit = true;
        S.enemyAttackPhase = 'stun';
        S.zombieCombatNextDecision = Infinity;
        // Give Olly a punch back so the stun is a real chance to hit her, without fully
        // resetting the combo - landing the stunning hit right at the end of a combo used
        // to wipe the counter back to 0 and hand him a whole second fresh combo for free
        // (6 hits before any cooldown, reported as feeling too generous). V9.82: refund one
        // slot instead of the whole counter.
        // V9.93: no punch refund any more. The stunning hit lands BEFORE the combo-complete check, so the
        // refund (3 -> 2, cooldown wiped) meant that hit never started the 10s rest, and Chain Goth could be
        // punched 4-5 times in a row. Chain Goth now obeys the same 3-punch rule as Zombie Goth.
        queueRingTutorial('stun');
    }

    function chooseChainAttack(nowMs, forced) {
        walkOff = null;   // V12.16
        chainFollowUp = false;   // V10.71: a fresh attack is never a follow-up (in case the last one was cut short by a stun)
        const next = forced || pickChainAttack();   // V11.99: was the next one in a fixed list
        S.chainPatternStep++;
        swipesSinceSlam = next === 'slam' ? 0 : swipesSinceSlam + 1;
        swipeHold = next === 'swipe' ? S.olly.hold(CHAIN_HARD ? 380 : 300) : 0;
        S.olly.expectHit(next === 'slam' ? CHAIN_SLAM_WARN_AT_MS : swipeWindupMs() + CHAIN_SWIPE_HIT_AT_MS);
        if (next === 'slam') {
            S.zombieCombatAttackType = 'slam';
            S.zombieCombatAttackHit = false;
            S.zombieCombatState = 'slam';
            S.zombieCombatStateStart = nowMs;
            S.enemyAttackPhase = 'windup';
            S.chainSwipeAim = S.player.x >= S.zombieCombatX ? 1 : -1;   // the side she is aiming at
            chainSlamFace = S.chainSwipeAim < 0 ? 'left' : 'right';   // she only ever starts the slam facing Olly
            chainSlamWarned = false; chainSlamWaveHit = 0; S.chainSlamHitSound = 0;
            playSfx('chain-rattle', .8);
            queueRingTutorial('yellow');
            ui.combatStatus.textContent = 'Two shockwaves, one each way. You cannot dodge them: JUMP!';
            return;
        }
        S.zombieCombatAttackType = 'swipe';
        S.zombieCombatAttackHit = false;
        S.zombieCombatState = 'windup';
        S.zombieCombatStateStart = nowMs;
        S.enemyAttackPhase = 'windup';
        playSfx('chain-rattle', .7);
        S.chainSwipeAim = S.player.x >= S.zombieCombatX ? 1 : -1;   // the side she is aiming at
        queueRingTutorial('red');
        ui.combatStatus.textContent = 'The Chain Goth whips her chain back. DODGE it!';
    }

    function updateChainAI(dt, nowMs) {
        if (!isChainFight() || S.playerDeathTriggered)
            return;

        if (S.zombieIntroActive) {
            if (nowMs >= S.zombieIntroEndAt) {
                S.zombieIntroActive = false;
                swipeHold = swipesSinceSlam = 0; walkOff = null; walkOffAt = nowMs;   // V11.99: a fresh fight
                S.zombieCombatState = 'chase';
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatNextDecision = nowMs;
                S.zombieCombatWalkIndex = 0;
                S.enemyAttackPhase = null;
                ui.combatStatus.textContent = 'The Chain Goth is coming for you. Get ready.';
            }
            return;
        }

        if (S.zombieCombatState === 'death') {
            if (nowMs >= S.zombieDeathEndAt)
                endCombat(true);
            return;
        }

        if (S.zombieCombatState === 'hit') {
            if (nowMs >= S.zombieHitStaggerUntil) {
                S.zombieHitLong = false; walkOff = null;
                S.zombieCombatState = 'chase';
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatNextDecision = nowMs + 220;
                S.enemyAttackPhase = null;
            }
            return;
        }

        const dx = S.player.x - S.zombieCombatX;
        const distance = Math.abs(dx);
        const direction = dx < 0 ? -1 : 1;

        if (S.zombieCombatState === 'ready') {
            if (distance > CHAIN_STAND_OFF + 40) {
                S.zombieCombatState = 'chase';
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatNextDecision = nowMs;
            } else if (wantsRoom(distance, nowMs)) {
                return;
            } else if (nowMs - S.zombieCombatStateStart >= 280 * (CHAIN_HARD?.recover || 1)) {
                chooseChainAttack(nowMs);
            }
            return;
        }

        if (S.zombieCombatState === 'chase') {
            if (walkOff) {   // V12.16: walking away to chain's length, facing the way she walks (see drawChainCombat)
                const nx = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX + walkOff.dir * 300 * (CHAIN_HARD?.speed || 1) * dt));
                const stuck = nx === S.zombieCombatX; S.zombieCombatX = nx;
                S.zombieCombatWalkIndex += dt * 1500; S.zombieCombatPrevX = nx;
                if (stuck || distance >= LENGTH || nowMs >= walkOff.until || (S.player.x - nx) * walkOff.dir > 0) chooseChainAttack(nowMs, swipesSinceSlam >= 3 ? 'slam' : 'swipe');
                return;
            }
            if (distance > CHAIN_STAND_OFF && distance < 430 && swipesSinceSlam < 3 && S.olly.speed() * direction < -230 && nowMs >= S.zombieCombatNextDecision) {   // V12.16: he is running at her: she swings now, so he runs into it
                chooseChainAttack(nowMs, 'swipe');
                return;
            }
            if (distance > SLAM_FROM && swipesSinceSlam > 0 && S.olly.farFor() > 1300 && nowMs >= S.zombieCombatNextDecision) {   // V11.99: he is hiding at the far end: she slams from where she is
                chooseChainAttack(nowMs, 'slam');
                return;
            }
            if (distance > CHAIN_STAND_OFF) {
                const desiredX = S.player.x - direction * (CHAIN_STAND_OFF - 20);
                const targetX = Math.max(280, Math.min(COMBAT_W - 280, desiredX));
                const step = Math.min(Math.abs(targetX - S.zombieCombatX), CHAIN_CHASE_SPEED * (CHAIN_HARD?.speed || 1) * dt);
                S.zombieCombatX += (targetX >= S.zombieCombatX ? 1 : -1) * step;
                S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX));
                S.zombieCombatWalkIndex += dt * 1000;
                S.zombieCombatPrevX = S.zombieCombatX;
                return;
            }
            if (wantsRoom(distance, nowMs)) return;
            if (nowMs >= S.zombieCombatNextDecision)
                chooseChainAttack(nowMs);
            return;
        }

        if (S.zombieCombatState === 'windup') {
            if (distance > CHAIN_STAND_OFF) S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX + direction * Math.min(distance - CHAIN_STAND_OFF, SWIPE_STEP * dt)));   // V11.99: she follows him while she winds up
            if (nowMs - S.zombieCombatStateStart >= swipeWindupMs()) {
                S.zombieCombatState = 'swipe';
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatAttackHit = false;
                S.enemyAttackPhase = 'active';
            }
            return;
        }

        if (S.zombieCombatState === 'swipe') {
            const elapsed = nowMs - S.zombieCombatStateStart;
            // The sweep is low along the floor in front of her: jumping or dodging avoids it.
            if (!S.zombieCombatAttackHit && elapsed >= CHAIN_SWIPE_HIT_AT_MS) {
                S.zombieCombatAttackHit = true;
                playSfx('chain-impact', .9);
                // Red swipe (short reach): only a dodge avoids it. Jumping (even over her) does not.
                applyZombieDamage(Math.round(CHAIN_SWIPE_DAMAGE * (CHAIN_HARD?.damage || 1)), CHAIN_SWIPE_RANGE, CHAIN_SWIPE_PUSH, nowMs, 'CHAIN SWIPE', false, false);   // red tier: dodge or jump both avoid it
            }
            if (elapsed >= CHAIN_SWIPE_TOTAL_MS + 60) {
                // V9.94 (Level 2): sometimes she whips the chain straight back for a second swipe.
                if (CHAIN_HARD && !chainFollowUp && Math.random() < CHAIN_HARD.followUp + (nowMs - S.lastDodgeStart < 900 ? .2 : -.15)) {   // V11.99: likelier when he has just rolled past the first one, rarer when he has not
                    chainFollowUp = true;
                    discover('atk:chainGoth:encore');   // V10.65: Tom's Journal
                    S.zombieCombatAttackType = 'swipe';
                    S.zombieCombatAttackHit = false;
                    S.zombieCombatState = 'windup';
                    S.zombieCombatStateStart = nowMs;
                    S.enemyAttackPhase = 'windup';
                    S.chainSwipeAim = S.player.x >= S.zombieCombatX ? 1 : -1;
                    playSfx('chain-rattle', .7);
                    ui.combatStatus.textContent = 'She swings it straight back round... DODGE again!';
                    return;
                }
                chainFollowUp = false;
                S.zombieCombatState = 'recover';
                S.zombieCombatStateStart = nowMs;
                S.zombieRecoveryDuration = CHAIN_RECOVER_MS * (CHAIN_HARD?.recover || 1) * restMul();
                S.enemyAttackPhase = 'recover';
            }
            return;
        }

        if (S.zombieCombatState === 'slam') {
            const elapsed = nowMs - S.zombieCombatStateStart;
            const aim = S.chainSwipeAim;
            // While she winds up she steps in towards Olly until he is about a jump away.
            if (elapsed < CHAIN_SLAM_WARN_AT_MS && (S.player.x - S.zombieCombatX) * aim > CHAIN_SLAM_CLOSE_TO) {
                const step = Math.min((S.player.x - S.zombieCombatX) * aim - CHAIN_SLAM_CLOSE_TO, CHAIN_SLAM_GLIDE * dt);
                S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX + aim * step));
            }
            // V9.37: two shockwaves. Wave 0 runs toward Olly's side, wave 1 runs the other way. Both hurt anything on the ground (only jumping avoids them).
            [[CHAIN_SLAM_WARN_AT_MS, aim], [CHAIN_SLAM_HIT_AT_MS, -aim]].forEach(([at, dirW], wi) => {
                if (elapsed < at || elapsed >= at + CHAIN_WAVE_MS) return;
                const bit = 1 << wi, waveT = elapsed - at;
                if (!((S.chainSlamHitSound | 0) & bit)) { S.chainSlamHitSound = (S.chainSlamHitSound | 0) | bit; playSfx('chain-impact-spin', .95); ui.combatStatus.textContent = wi === 0 ? 'Shockwave! ...and another one the other way. JUMP!' : 'The second shockwave! JUMP!'; }
                if ((chainSlamWaveHit | 0) & bit) return;
                const grow = Math.min(1, waveT / CHAIN_WAVE_GROW_MS);
                const reach = 30 + CHAIN_WAVE_REACH * (1 - Math.pow(1 - grow, 2));
                const rel = (S.player.x - S.zombieCombatX) * dirW;   // > 0 = in the direction this wave is travelling
                const airborne = S.jumping || S.jumpOffset < -20;
                if (rel > -20 && rel < reach && !airborne && !(S.player.invuln > nowMs)) {   // V9.80: dodging also avoids a shockwave
                    chainSlamWaveHit = (chainSlamWaveHit | 0) | bit;
                    applyZombieDamage(Math.round(CHAIN_SLAM_DAMAGE * (CHAIN_HARD?.damage || 1)), 1e5, CHAIN_SLAM_PUSH, nowMs, 'CHAIN SLAM', true, true);
                }
            });
            if (elapsed >= CHAIN_SLAM_TOTAL_MS) {
                S.zombieCombatState = 'recover';
                S.zombieCombatStateStart = nowMs;
                S.zombieRecoveryDuration = (CHAIN_RECOVER_MS + 250) * (CHAIN_HARD?.recover || 1) * restMul();
                S.enemyAttackPhase = 'recover';
            }
            return;
        }

        if (S.zombieCombatState === 'stun') {
            if (nowMs - S.zombieCombatStateStart >= CHAIN_STUN_MS) {
                S.chainStunHits = 0;
                S.zombieCombatState = 'chase';
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatNextDecision = nowMs + 300;
                S.zombieCombatWalkIndex = 0;
                S.enemyAttackPhase = null;
                ui.combatStatus.textContent = 'The Chain Goth shakes it off.';
            }
            return;
        }

        if (S.zombieCombatState === 'recover') {
            const desiredX = S.player.x - direction * (CHAIN_STAND_OFF - 20);
            const step = Math.min(Math.abs(desiredX - S.zombieCombatX), 95 * dt);
            if (step > 0.5) {
                S.zombieCombatX += (desiredX >= S.zombieCombatX ? 1 : -1) * step;
                S.zombieCombatX = Math.max(170, Math.min(COMBAT_W - 170, S.zombieCombatX));
            }
            S.zombieCombatWalkIndex += dt * 1000;
            if (nowMs - S.zombieCombatStateStart >= S.zombieRecoveryDuration) {
                S.zombieCombatState = 'ready';
                S.zombieCombatStateStart = nowMs;
                S.zombieCombatNextDecision = nowMs + 280;
                S.enemyAttackPhase = null;
            }
            return;
        }
    }
    return { drawChainCombat, startChainStun, triggerChainDeath, updateChainAI };
}

export { CHAIN_ATLAS_DATA, CHAIN_HURT_HEAVY_MS, CHAIN_HURT_NORMAL_MS, CHAIN_STUN_HITS, CHAIN_STUN_HIT_WINDOW_MS, CHAIN_STUN_MS, chainAtlas, clearChainLastGood, drawChainAtlasFrame, setChainHard };
