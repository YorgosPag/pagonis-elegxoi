---
status: προτεινόμενη
date: 2026-12-23
decision-makers: Γιώργος
---

# Ένας κοινός μηχανισμός αρθρώσεων για κάθε κινητό αντικείμενο του 3D (ΚΙΝ-01)

## Πλαίσιο και πρόβλημα

Ο Γιώργος θέλει έναν μηχανισμό κίνησης για όλα τα κινητά αντικείμενα του 3D (`public/v3`). Αυτό καλύπτει τα φύλλα θυρών και παραθύρων, τα ρολά (πάνω και κάτω), τα πατζούρια και τις πόρτες ντουλαπιών, βιβλιοθηκών και συρταριών. Σήμερα υπάρχει μόνο το `fylla_ifc.js` (#492, PR #511), που περιστρέφει φύλλα γύρω από τον άξονα των μεντεσέδων, και τίποτα για τα υπόλοιπα. Κάθε νέο είδος δεν πρέπει να γράφει δική του κίνηση (ADR-0002: κάθε λειτουργία μία φορά ως κοινό module v3), και τα δεδομένα έρχονται μόνο από το IFC (Κ-099). Εισιτήρια: #513 (λωρίδα Β) και pagonis-bim#338 (λωρίδα Α).

## Παράγοντες απόφασης

* **Μία πηγή αλήθειας (Κ-099).** Ο άξονας και τα όρια βγαίνουν από το IFC, ποτέ από χειροποίητο αρχείο.
* **Διεθνή πρότυπα (ADR-0004).** Ό,τι δίνει το IFC 4.3 το παίρνουμε από εκεί. Για ό,τι δεν δίνει, ακολουθούμε το κοινό μοντέλο των προτύπων γραφικών και ρομποτικής.
* **Καμία φυσική προσομοίωση.** Η σελίδα δείχνει μόνο θέσεις (ανοιχτό / κλειστό / ενδιάμεσα) και δουλεύει χωρίς διακομιστή, στο Spark.

## Τι δίνει και τι δεν δίνει το πρότυπο (έρευνα 23/12/2026)

Οι σελίδες του IFC 4.3 είναι οι επίσημες σελίδες του RELEASE στο `standards.buildingsmart.org`.

**IFC 4.3: θύρες και παράθυρα**

* Το φύλλο ανοίγει πάντα προς τη θετική Y του τοπικού συστήματος: «The door panel (for swinging doors) opens always into the direction of the positive Y axis of the local placement». — [IfcDoor](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/IfcDoor.htm)
* Αριστερά και δεξιά ορίζονται «as viewed in the direction of the positive y-axis». Αυτό σημαίνει αριστερά = x ελάχιστο, με το Z πάνω. Στις δίφυλλες ανοιγόμενες προς δύο κατευθύνσεις μετρά η κύρια κατεύθυνση κίνησης. — [IfcDoorTypeOperationEnum](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/IfcDoorTypeOperationEnum.htm)
* Στα παράθυρα αριστερά και δεξιά ορίζονται «viewed from the outside», δηλαδή επίσης προς +Y. — [IfcWindowPanelOperationEnum](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/IfcWindowPanelOperationEnum.htm)
* Το ίδιο το πρότυπο σημειώνει ότι η «αριστερή πόρτα» ορίζεται διαφορετικά σε κάθε χώρα (IfcDoor). Γι' αυτό ακολουθούμε μόνο τη σύμβαση του IFC και όχι τη σύμβαση κάποιας χώρας.
* **Δεν υπάρχει πουθενά γωνία ανοίγματος ούτε κατάσταση ανοιχτό / κλειστό.** Ελέγχθηκαν τα [Pset_DoorCommon](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/Pset_DoorCommon.htm), [Pset_DoorPanelProperties](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/Pset_DoorPanelProperties.htm), [IfcDoorPanelProperties](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/IfcDoorPanelProperties.htm) και [IfcWindowPanelProperties](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/IfcWindowPanelProperties.htm).
  * Οι οντότητες `Ifc…PanelProperties` καταργούνται στο 4.3.2.0 υπέρ των `Pset_…PanelProperties`.
  * Το `Pset_WindowCommon` δεν το ανοίξαμε· με αναλογία προς το `Pset_DoorCommon` δεν αναμένεται να έχει γωνία.

**IFC 4.3: σκίαστρα και έπιπλα**

* Το `IfcShadingDeviceTypeEnum` έχει μόνο AWNING, JALOUSIE, SHUTTER, USERDEFINED και NOTDEFINED. Το ρολό δηλώνεται ως SHUTTER ή USERDEFINED. — [IfcShadingDeviceTypeEnum](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/IfcShadingDeviceTypeEnum.htm)
* Το [Pset_ShadingDeviceCommon](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/Pset_ShadingDeviceCommon.htm) δεν έχει ποσοστό ανοίγματος ούτε θέση.
* Το [IfcFurnitureTypeEnum](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/IfcFurnitureTypeEnum.htm) δεν περιγράφει κινητά μέρη.

**IFC 4.3: κινηματική**

* Το μόνο κινηματικό που υπάρχει είναι το **`Pset_ElementKinematics`** (νέο στο 4.3 ADD2). — [Pset_ElementKinematics](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/Pset_ElementKinematics.htm)
  * Περιέχει: CyclicRange (γωνία), LinearRange (μήκος), πίνακες χρόνου–γωνίας και χρόνου–απόστασης, μέγιστες ταχύτητες, MinimumTime.
  * **Δεν έχει** άξονα, σημείο περιστροφής, ποιο μέρος κινείται, ούτε τρέχουσα κατάσταση.
  * Ο όγκος που σαρώνει η κίνηση μπορεί να δοθεί ως αναπαράσταση «Clearance» ([IfcShapeRepresentation](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/IfcShapeRepresentation.htm)).
* Δεν βρέθηκε οντότητα `IfcKinematic*` ούτε μοντέλο άρθρωσης για μέρη θυρών ή επίπλων. **Εδώ σταματά το πρότυπο.**
* Δικά μας σύνολα ιδιοτήτων **δεν** παίρνουν το πρόθεμα `Pset_`: «shall have a Name value not including the "Pset_" prefix». — [IfcPropertySet](https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/lexical/IfcPropertySet.htm)

**Πρότυπα γραφικών και ρομποτικής**

* **OpenUSD UsdPhysics:** άρθρωση = `body0` / `body1`, τοπικά πλαίσια `localPos` / `localRot`, τύποι revolute, prismatic, fixed κ.ά., με όρια και οδηγό ανά βαθμό ελευθερίας. — [UsdPhysics](https://openusd.org/release/api/usd_physics_page_front.html)
  * Στο `PhysicsRevoluteJoint` ο άξονας είναι X, Y ή Z και τα όρια σε **μοίρες**. — [RevoluteJoint](https://openusd.org/release/api/class_usd_physics_revolute_joint.html)
  * Στο `PrismaticJoint` τα όρια είναι σε μονάδες μήκους. — [PrismaticJoint](https://openusd.org/release/api/class_usd_physics_prismatic_joint.html)
* **URDF:** τύποι revolute, continuous, prismatic, fixed, floating, planar. Πεδία `axis xyz`, `origin xyz/rpy`, `limit lower/upper`, `mimic`. — [urdf.xsd](https://raw.githubusercontent.com/ros/urdfdom/master/xsd/urdf.xsd)
* **SDFormat 1.12:** `axis/xyz` στο πλαίσιο της άρθρωσης, όρια σε **ακτίνια** ή μέτρα. — [SDFormat joint](http://sdformat.org/spec/1.12/joint)
* **X3D (ISO/IEC 19775-1 V4.0):**
  * `SingleAxisHingeJoint` (anchorPoint, axis, minAngle / maxAngle σε ακτίνια) και `SliderJoint`. — [rigidBodyPhysics](https://www.web3d.org/documents/specifications/19775-1/V4.0/Part01/components/rigidBodyPhysics.html)
  * Χωρίς φυσική, το κλασικό μοτίβο είναι: TimeSensor `fraction` 0..1 → Interpolator → Transform. — [interpolators](https://www.web3d.org/documents/specifications/19775-1/V4.0/Part01/components/interpolators.html)
* **glTF:**
  * Το `KHR_animation_pointer` έχει επικυρωθεί. — [README](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_animation_pointer/README.md)
  * Το `KHR_physics_rigid_bodies` με αρθρώσεις είναι ακόμη σχέδιο. — [PR #2424](https://github.com/KhronosGroup/glTF/pull/2424)
  * Το `OMI_physics_joint` είναι στο στάδιο 1, χωρίς οδηγούς, και θέλει δυναμικά σώματα. — [OMI_physics_joint](https://omigroup.github.io/gltf-extensions/OMI_physics_joint)
  * Άρα **δεν υπάρχει επικυρωμένος τρόπος στο glTF** να δηλωθεί άρθρωση χωρίς φυσική.

**Τι κάνουν οι μεγάλοι**

* **Revit:**
  * Οι πόρτες έχουν «Flip Hand» (πλευρά μεντεσέδων) και «Flip Facing» (φορά ανοίγματος). — [Revit help](https://help.autodesk.com/cloudhelp/2022/ENU/Revit-ArchDesign/files/GUID-ED3765CA-7876-4716-8AB3-7482810BC775.htm)
  * Η γωνία ανοίγματος δεν υπάρχει έτοιμη. Είναι μοτίβο οικογένειας: γραμμή αναφοράς στον μεντεσέ και παράμετρος γωνίας. — [Revit families](https://help.autodesk.com/cloudhelp/2024/ENU/Revit-Customize/files/GUID-2CC03D92-B5F8-4FD1-9AE1-D440112CFD2D.htm)
* **Archicad:** γωνία ανοίγματος χωριστά για 2D και 3D, απόσταση ανοίγματος για συρόμενες, λαβές (hotspots). — [Archicad 27](https://help.graphisoft.com/AC/27/INT/_AC27_Help/151_DoorWindowCustomSettings/151_DoorWindowCustomSettings-13.htm)
* **Allplan:** τα ρολά έχουν παράμετρο «Opened by %». — [Allplan](https://help.allplan.com/Allplan/2018-1/1032/Allplan/79827.htm)
* **Twinmotion:** εργαλεία Rotator και Translator με γωνία ή απόσταση, και ζώνη ενεργοποίησης κοντά στον επισκέπτη. — [Twinmotion animators](https://dev.epicgames.com/documentation/en-us/twinmotion/twinmotion-animator-tools-reference)
* **Viewers στο web:** μετακινούν μέρη με μετασχηματισμούς την ώρα που τρέχουν, **χωρίς** δηλωτική μορφή άρθρωσης.
  * xeokit: `SceneModelTransform`. — [xeokit](https://xeokit.io/blog/dynamically-movable-model-objects)
  * Autodesk APS: `updateAnimTransform` ανά fragment. — [APS](https://aps.autodesk.com/blog/working-2d-and-3d-scenes-and-geometry-forge-viewer)
  * Bentley iTwin: `RenderSchedule` με transform timelines. — [iTwin](https://www.itwinjs.org/learning/display/timelineanimation)
* **Δεν ερευνήθηκαν (χωρίς πηγή):** Enscape, Unreal Datasmith, IKEA, Matterport. Δεν βρέθηκε επίσης πηγή για το πώς σχεδιάζεται γεωμετρικά το τύλιγμα του ρολού. Αυτό μένει επιλογή υλοποίησης.

## Επιλογές που εξετάστηκαν

* **Α. Κίνηση ανά είδος.** Ξεχωριστή λογική για φύλλα (`fylla_ifc.js`), ρολά, ντουλάπια κ.λπ. Απορρίφθηκε: διπλός κώδικας και παραβιάζει το ADR-0002.
* **Β. Κινούμενα σχέδια μέσα στο GLB** (glTF animations / `KHR_animation_pointer`). Απορρίφθηκε για δύο λόγους:
  * τα κλιπ δεν δηλώνουν άξονα ούτε όρια, άρα δεν υπάρχει τιμή 0..1 που να ρυθμίζεται·
  * το GLB του έργου ενώνει τα πλέγματα κατά υλικό (features), όχι σε κόμβους ανά στοιχείο.
* **Γ. Φυσική προσομοίωση** (KHR_physics, PhysX, OMI). Απορρίφθηκε: είναι σχέδια ή στάδιο 1, βαριά, και δεν χρειάζεται δύναμη ή σύγκρουση.
* **Δ. Κοινό κινηματικό μοντέλο άρθρωσης** (το κοινό μέρος των USD, URDF, SDF και X3D) με τιμή 0..1 (όπως Archicad, Allplan και X3D). Η πηγή του είναι το IFC.

## Απόφαση

Επιλέχθηκε το **Δ**: ένα module, το `public/v3/arthroseis.js`, που κινεί κάθε κινητό αντικείμενο.

**Μοντέλο άρθρωσης** (όπως URDF / UsdPhysics, χωρίς φυσική):

* `typos`:
  * `peristrofi` (revolute): φύλλα, πατζούρια, πόρτες ντουλαπιών·
  * `olisthisi` (prismatic): συρόμενα, συρτάρια·
  * `tyligma`: ρολό, ολίσθηση που κόβεται στη γραμμή του κουτιού.
* `axonas`: `{simeio, katefthynsi}` σε συντεταγμένες κόσμου (Y πάνω, όπως το GLB).
* `oria`: `{kato, pano}`. **Μονάδες σταθερές: ακτίνια μέσα στον κώδικα (όπως URDF / SDF / X3D) και μοίρες στο IFC** (όπως UsdPhysics, IfcPlaneAngleMeasure σε μοίρες). Η μετατροπή γίνεται μία φορά, στην ανάγνωση.
* `timi` 0..1: 0 = κλειστό, δηλαδή η θέση του IFC. Αποθηκεύεται ως IfcNormalisedRatioMeasure, όπως το «Opened by %» του Allplan και το `fraction` του X3D.
* Πολλαπλές αρθρώσεις ανά στοιχείο, με `leitourgia`. Για παράδειγμα, το ανοιγόμενο-ανακλινόμενο έχει ANOIGMA (κάθετος άξονας) και ANAKLISI (οριζόντιος άξονας κάτω).

**Από πού βγαίνει η άρθρωση (σειρά προτεραιότητας, Κ-099):**

1. **Σύνολο ιδιοτήτων `PAGONIS_Arthrosi`** στο IFC. Χωρίς `Pset_`, κατά το IfcPropertySet. Εξάγεται ως πεδίο `arth` του feature.
   * Ιδιότητες: `JointType` (REVOLUTE / PRISMATIC / ROLL), `AxisLocation`, `AxisDirection`, `LowerLimit`, `UpperLimit` (μοίρες ή m), `DefaultValue` (0..1), `Mode`, `ParentGlobalId`.
   * Περισσότερες αρθρώσεις δίνονται με IfcPropertyListValue.
   * Αντικαθιστά το προτεινόμενο `Pset_PAGONIS_Katastasi` του #477.
2. **OperationType του IFC + τοπικό πλαίσιο του στοιχείου.**
   * Πίνακας `PROTYPA_POREIAS` για IfcDoorTypeOperationEnum / IfcWindowPanelOperationEnum.
   * Σύμβαση του προτύπου: άνοιγμα προς +Y, αριστερά = x ελάχιστο όταν κοιτάς προς +Y.
   * Όπου υπάρχει `Pset_ElementKinematics.CyclicRange` / `LinearRange`, δίνει τα όρια.
3. **Γεωμετρία μεντεσέδων** (#492). Ο άξονας βγαίνει από τα `ΜΕΝΤΕΣΕΣ_ΕΠΑΝΩ/ΚΑΤΩ`, μέσω `apoAxonaMentesedon`.

Χωρίς καμία πηγή **τίποτα δεν κινείται** και η αιτία αναφέρεται (`choris`). Δεν μαντεύουμε άξονα.

**Κίνηση:** ανά κορυφή, όπως στο `fylla_ifc.js`.

* Κρατά τις αρχικές θέσεις ανά feature και ξεκινά πάντα από αυτές, άρα δεν συσσωρεύεται σφάλμα.
* Μετατρέπει matrixWorld → κόσμος → πίσω στο πλέγμα, όπως οι runtime transforms των xeokit / APS / iTwin.
* Το `fylla_ifc.js` (#511) γίνεται λεπτός προσαρμογέας πάνω στο `arthroseis.js`, με σειρά `vresFylla` → `apoAxonaMentesedon` → `elegktisKinisis`. Δεύτερη υλοποίηση δεν γράφεται.

**Βήματα (#513):**

1. module και θύρες / παράθυρα (αυτό το PR);
2. απορρόφηση του `fylla_ifc.js`;
3. ρολά και πατζούρια;
4. έπιπλα.

Η λωρίδα Α (pagonis-bim#338) εξάγει τους μεντεσέδες ως features στο GLB και το `PAGONIS_Arthrosi`, σε συνεννόηση με το #477.

### Συνέπειες

* **Καλό:** ένας κώδικας για όλα τα κινητά. Κάθε νέο είδος χρειάζεται μόνο πηγή άρθρωσης, όχι νέα κίνηση.
* **Καλό:** ακολουθεί το IFC όπου υπάρχει (OperationType, σύμβαση +Y, Pset_ElementKinematics) και το κοινό μοντέλο USD / URDF όπου το IFC σταματά.
* **Καλό:** η τιμή 0..1 μπορεί αργότερα να αποθηκευτεί ανά όψη ή θέμα, όπως η κατάσταση ανοιχτό / κλειστό του #477.
* **Κακό:** το `PAGONIS_Arthrosi` είναι δικό μας. Αν το buildingSMART βγάλει πρότυπο κινηματικής, θέλει νέο ADR και μετάπτωση.
* **Κακό:** μέχρι να εξαχθούν οι μεντεσέδες και το `PAGONIS_Arthrosi` (pagonis-bim#338), μόνο τα στοιχεία με OperationType και πλαίσιο, ή με μεντεσέδες, κινούνται.
* **Κακό:** το γεωμετρικό τύλιγμα του ρολού (ολίσθηση με αποκοπή) δεν στηρίζεται σε πηγή. Είναι δική μας επιλογή.

### Έλεγχος

Το `scripts/__tests__/v3_arthroseis.test.mjs` ελέγχει:

* το μοντέλο και τα όρια·
* τον Rodrigues απέναντι στο Matrix4 του three·
* την ολίσθηση και το τύλιγμα·
* τη σειρά πηγών: `arth`, μετά OperationType, μετά μεντεσέδες· χωρίς πηγή, καμία κίνηση·
* τη σύμβαση αριστερά / δεξιά και +Y για SINGLE_SWING_LEFT/RIGHT·
* την ακριβή επαναφορά μετά από 50 τυχαίες θέσεις.

Το `scripts/__tests__/v3.test.mjs` ελέγχει τους κανόνες του πακέτου v3.

Το `scripts/__tests__/adr14_mia_kinisi.test.mjs` κοκκινίζει όταν ένα module του `public/v3` γράφει δική του κίνηση (περιστροφή γύρω από άξονα, γωνία, quaternion, θέση ή πίνακας αντικειμένου, εγγραφή κορυφών) έξω από το `arthroseis.js`. Εξαιρούνται μόνο τα αρχεία ενός ρητού καταλόγου, το καθένα με λόγο: κάμερα, φως, βοηθητική γεωμετρία (κύβος, λαβές τομής, βέλη), στατική θέση ή μεταβατικό. Ο κατάλογος δεν μεγαλώνει χωρίς απόφαση, και αρχείο που δεν κινεί πια βγαίνει από αυτόν. Μεταβατικό σήμερα δεν υπάρχει κανένα. Το τεστ διαβάζει κείμενο, άρα δεν πιάνει `applyQuaternion`, `applyMatrix4` και `lookAt` (νόμιμα σε διανύσματα και κάμερα), ούτε εγγραφή με `rotation['y']` ή `Object.assign`.

Τα κινητά της σελίδας μελέτης (`public/v3/anoigma_fyllon.js`) γίνονται αρθρώσεις στο πλαίσιο του γονέα τους και κινούνται ως ολόκληρα αντικείμενα με το `kinisiAntikeimenou` του `arthroseis.js`. Το `scripts/__tests__/v3_anoigma_fyllon.test.mjs` συγκρίνει την κίνηση με τον προηγούμενο τύπο.

## Περισσότερα

* Εισιτήρια: #513 (ΚΙΝ-01), pagonis-bim#338 (ΚΙΝ-01-Α), #492 / PR #511 (φύλλα από μεντεσέδες), #477 / #478 (κατάσταση ανοιχτό / κλειστό).
* Σχετικά ADR: 0002 (μία πηγή αλήθειας), 0004 (διεθνή πρότυπα).
