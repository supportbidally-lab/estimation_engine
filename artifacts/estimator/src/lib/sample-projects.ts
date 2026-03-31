import type { ScopeData, ProjectInfo } from "@workspace/api-client-react";

export interface SampleProject {
  id: string;
  label: string;
  description: string;
  tag: string;
  projectInfo: ProjectInfo;
  scope: ScopeData;
}

export const sampleProjects: SampleProject[] = [
  {
    id: "k12-school",
    label: "BASIS Leander K-12 School",
    description: "Two-story commercial school — 18 items across classrooms, science lab, media center, and corridors.",
    tag: "Commercial",
    projectInfo: {
      firstName: "Sarah",
      lastName: "Chen",
      email: "sarah.chen@pacificgc.com",
      company: "Pacific GC Inc",
      projectName: "BASIS Leander K-12 School",
      role: "General Contractor",
    },
    scope: {
      projectType: "Commercial — K-12 School",
      buildingLevels: 2,
      drawingTypesFound: ["Floor Plan", "RCP", "Elevations", "Millwork Schedule"],
      detailingLevel: "Standard",
      detailingReason: "Standard hardware callouts per AWI Custom grade with section cuts at each room elevation",
      totalItems: 18,
      totalBaseHours: 124,
      scopeSummary: {
        casework: { count: 8, hours: 62 },
        millwork: { count: 4, hours: 38 },
        trim: { count: 4, hours: 14 },
        countertop: { count: 2, hours: 10 },
      },
      projectCrux: "Two-story K-12 school with heavy casework in classrooms and science labs. Reception desk and circulation desk are custom millwork requiring premium finish coordination. Trophy display cases in corridors need tempered glass and LED lighting integration.",
      keyRisks: [
        "Verify science lab countertop chemical resistance specs before shop drawing submittal",
        "Coordinate under-cabinet lighting with electrical — confirm junction box locations",
        "Trophy case LED lighting requires dedicated circuit — confirm with electrical drawings",
      ],
      rfis: [
        { id: "RFI-001", subject: "Science lab countertop chemical resistance spec", description: "Epoxy resin specified but manufacturer and chemical resistance rating not provided. Need SEFA 8-2010 compliance confirmation.", drawingRef: "A-403", priority: "High", discipline: "Millwork" },
        { id: "RFI-002", subject: "Trophy case glass type and thickness", description: "Tempered glass called out but thickness (3/8 vs 1/2) and edge treatment not specified.", drawingRef: "A-400", priority: "Medium", discipline: "Millwork" },
        { id: "RFI-003", subject: "Student cubby HPL color selection", description: "HPL laminate specified for cubbies but color/pattern not called out on finish schedule.", drawingRef: "A-201", priority: "Low", discipline: "Arch" },
      ],
      riskAnalysis: [
        { id: "RISK-001", title: "Chemical-resistant cabinet interiors", description: "Science lab base cabinets require chemical-resistant laminate interior. Specialty product with 4-6 week lead time.", severity: "High", category: "Material", mitigation: "Identify chemical-resistant laminate supplier and place order within first week of shop drawing approval." },
        { id: "RISK-002", title: "Trophy case LED integration", description: "LED lighting inside trophy cases requires coordination with electrical for dedicated circuit and dimming control.", severity: "Medium", category: "Coordination", mitigation: "Issue RFI to electrical contractor for circuit routing before trophy case fabrication begins." },
      ],
      projectReport: {
        executiveSummary: "Two-story K-12 school facility with heavy casework in classrooms and specialized science lab cabinetry. Media center features custom circulation desk and extensive display shelving. Trophy display cases in corridors add complexity with glass and LED integration. Overall scope is well-structured with standard AWI Custom grade detailing throughout.",
        complexityRating: "Medium",
        complexityFactors: ["Science lab specialized materials", "Trophy case glass integration", "Multi-level scope", "High item count"],
        drawingCoverage: { "Floor Plans": "Complete", "RCPs": "Complete", "Elevations": "Complete", "Millwork Schedule": "Complete", "Sections": "Partial" },
        recommendations: ["Confirm science lab countertop SEFA compliance", "Request electrical coordination for trophy case LEDs", "Verify student cubby laminate color before fabrication"],
      },
      levels: [
        {
          level: "Level 1 — Administration & Science",
          rooms: [
            {
              room: "Main Office — Room 101",
              roomType: "office",
              items: [
                { item: "Reception Desk", category: "millwork", unit: "EA", qty: 1, baseHours: 14, drawingRefs: ["A-101", "A-401"], notes: "Custom L-shape, solid surface top, wire management grommets" },
                { item: "Upper Wall Cabinets", category: "casework", unit: "LF", qty: 12, baseHours: 3, drawingRefs: ["A-101"], notes: "Painted maple, adjustable shelves" },
                { item: "Base Cabinets with Drawers", category: "casework", unit: "LF", qty: 16, baseHours: 4.5, drawingRefs: ["A-101", "A-401"], notes: "Soft-close Blum hinges, file drawer inserts" },
                { item: "Mail Sorter Wall Unit", category: "casework", unit: "EA", qty: 1, baseHours: 6, drawingRefs: ["A-401"], notes: "24 cubbies, painted MDF, wall-mounted" },
              ],
            },
            {
              room: "Science Lab — Room 108",
              roomType: "lab",
              items: [
                { item: "Lab Benches (Island)", category: "casework", unit: "EA", qty: 6, baseHours: 5, drawingRefs: ["A-103", "A-403"], notes: "Epoxy resin tops, gas valve cutouts, knee space" },
                { item: "Perimeter Base Cabinets", category: "casework", unit: "LF", qty: 24, baseHours: 3.5, drawingRefs: ["A-103"], notes: "Chemical-resistant laminate interior" },
                { item: "Chemical Storage Cabinet", category: "casework", unit: "EA", qty: 2, baseHours: 4, drawingRefs: ["A-103"], notes: "Ventilated, acid-resistant, self-closing" },
                { item: "Lab Countertops", category: "countertop", unit: "LF", qty: 30, baseHours: 5, drawingRefs: ["A-103", "A-403"], notes: "Epoxy resin, chemical resistant, integral backsplash" },
              ],
            },
          ],
        },
        {
          level: "Level 2 — Classrooms & Media Center",
          rooms: [
            {
              room: "Classroom 201",
              roomType: "classroom",
              items: [
                { item: "Teacher Storage Wall", category: "casework", unit: "LF", qty: 10, baseHours: 3.5, drawingRefs: ["A-201"], notes: "Locking upper cabinets, open shelves below" },
                { item: "Student Cubbies", category: "casework", unit: "EA", qty: 30, baseHours: 2, drawingRefs: ["A-201"], notes: "Open shelving, HPL laminate, name tag slots" },
              ],
            },
            {
              room: "Media Center — Room 210",
              roomType: "library",
              items: [
                { item: "Circulation Desk", category: "millwork", unit: "EA", qty: 1, baseHours: 10, drawingRefs: ["A-205", "A-405"], notes: "ADA-compliant, integrated power/data, book return slot" },
                { item: "Display Shelving System", category: "millwork", unit: "LF", qty: 40, baseHours: 4, drawingRefs: ["A-205"], notes: "Adjustable shelves, decorative end caps, anti-tip" },
              ],
            },
            {
              room: "Corridors & Common Areas",
              roomType: "corridor",
              items: [
                { item: "Trophy Display Case", category: "millwork", unit: "EA", qty: 2, baseHours: 8, drawingRefs: ["A-200", "A-400"], notes: "Tempered glass, LED lighting, lockable, walnut veneer frame" },
                { item: "Base Trim", category: "trim", unit: "LF", qty: 320, baseHours: 4.8, drawingRefs: ["A-200"], notes: "Painted hardwood, 4.25in profile" },
                { item: "Door Casing Trim", category: "trim", unit: "EA", qty: 24, baseHours: 4.8, drawingRefs: ["A-200"], notes: "Painted to match, 3-piece profile" },
                { item: "Crown Moulding", category: "trim", unit: "LF", qty: 80, baseHours: 2.4, drawingRefs: ["A-200"], notes: "Media center and main office only" },
                { item: "Windowsill Trim", category: "trim", unit: "LF", qty: 60, baseHours: 2, drawingRefs: ["A-200"], notes: "Painted poplar, bullnose edge" },
              ],
            },
          ],
        },
      ],
    } as ScopeData,
  },

  {
    id: "boutique-hotel",
    label: "The Mercer Boutique Hotel",
    description: "Three-level luxury hotel — 22 items across lobby, bar, presidential suite, and ballroom.",
    tag: "Hospitality",
    projectInfo: {
      firstName: "Marcus",
      lastName: "Webb",
      email: "marcus@luxdev.com",
      company: "LuxDev Partners",
      projectName: "The Mercer Boutique Hotel",
      role: "Owner / Developer",
    },
    scope: {
      projectType: "Hospitality — Boutique Hotel",
      buildingLevels: 3,
      drawingTypesFound: ["Floor Plan", "Elevations", "Millwork Details", "Finish Schedule"],
      detailingLevel: "Premium",
      detailingReason: "Premium detailing required for book-matched veneer panels, backlit onyx, and brass inlay tolerances",
      totalItems: 22,
      totalBaseHours: 210,
      scopeSummary: {
        casework: { count: 5, hours: 38 },
        millwork: { count: 8, hours: 100 },
        trim: { count: 4, hours: 28 },
        countertop: { count: 3, hours: 22 },
        specialty: { count: 2, hours: 22 },
      },
      projectCrux: "Upscale boutique hotel with premium walnut veneer throughout lobby and bar. Backlit onyx bar top is signature design element requiring structural coordination. Presidential suite features cedar-lined closets and floating walnut vanities. Ballroom includes acoustic panels and multi-piece crown moulding.",
      keyRisks: [
        "Walnut veneer grain matching across 480 SF of lobby panels — requires flitch selection at mill",
        "Backlit onyx bar top needs structural steel support coordination with engineer",
        "Brass inlay tolerances at 1/64in — CNC routing mandatory, hand finishing",
        "Cedar closet lining requires fire-rated substrate behind — verify with code review",
      ],
      rfis: [
        { id: "RFI-001", subject: "Walnut veneer flitch selection approval", description: "480 SF of book-matched veneer requires flitch selection at mill. Need architect approval process and timeline.", drawingRef: "A-501", priority: "High", discipline: "Arch" },
        { id: "RFI-002", subject: "Onyx slab structural support details", description: "Backlit onyx bar top requires steel substrate but structural details not provided. Need engineer coordination.", drawingRef: "A-503", priority: "High", discipline: "MEP" },
        { id: "RFI-003", subject: "Brass inlay finish specification", description: "Brass inlay called out but finish (polished, brushed, antiqued) and protective coating not specified.", drawingRef: "A-501", priority: "Medium", discipline: "Millwork" },
        { id: "RFI-004", subject: "Cedar closet fire rating requirement", description: "Cedar-lined closet may require fire-rated substrate behind cedar. Need code compliance confirmation.", drawingRef: "A-504", priority: "High", discipline: "GC" },
      ],
      riskAnalysis: [
        { id: "RISK-001", title: "Walnut veneer flitch availability", description: "480 SF of book-matched walnut veneer requires single flitch selection. Market availability is limited and lead time is 10-14 weeks.", severity: "Critical", category: "Material", mitigation: "Begin flitch sourcing immediately and submit three options to architect within 2 weeks." },
        { id: "RISK-002", title: "Backlit onyx structural coordination", description: "40 lb/SF onyx slabs require structural steel support not shown in current drawings. Potential for field conflicts with MEP.", severity: "High", category: "Coordination", mitigation: "Request structural engineer review and MEP coordination meeting before fabrication." },
        { id: "RISK-003", title: "Brass inlay CNC tolerance", description: "1/64in brass inlay tolerances require CNC routing with hand finishing. Any template error will ruin veneer panel.", severity: "High", category: "Constructability", mitigation: "Create full-size mockup for architect approval before production. Budget for 10% material waste." },
      ],
      projectReport: {
        executiveSummary: "Premium boutique hotel project with extensive custom millwork throughout lobby, bar, presidential suite, and ballroom. Signature design elements include 480 SF of book-matched walnut veneer and backlit onyx bar top requiring exceptional coordination. Very high complexity driven by premium materials, tight tolerances, and multi-trade coordination requirements.",
        complexityRating: "Very High",
        complexityFactors: ["Book-matched veneer", "Backlit onyx", "Brass inlay", "Cedar fire rating", "Multi-level premium scope"],
        drawingCoverage: { "Floor Plans": "Complete", "Elevations": "Complete", "Millwork Details": "Complete", "Finish Schedule": "Complete", "Sections": "Partial", "RCPs": "Missing" },
        recommendations: ["Begin walnut flitch sourcing immediately", "Request structural review for onyx support", "Create brass inlay mockup before production", "Verify cedar closet fire code compliance"],
      },
      levels: [
        {
          level: "Lobby Level",
          rooms: [
            {
              room: "Grand Lobby",
              roomType: "lobby",
              items: [
                { item: "Front Desk", category: "millwork", unit: "EA", qty: 1, baseHours: 24, drawingRefs: ["A-101", "A-501"], notes: "Walnut veneer, brass edge banding, stone top, ADA section" },
                { item: "Concierge Station", category: "millwork", unit: "EA", qty: 1, baseHours: 16, drawingRefs: ["A-101", "A-501"], notes: "Matching walnut, integrated monitor arm" },
                { item: "Wall Paneling", category: "millwork", unit: "SF", qty: 480, baseHours: 18, drawingRefs: ["A-101", "A-501", "A-502"], notes: "Book-matched walnut veneer, reveals at 24in OC" },
              ],
            },
            {
              room: "Hotel Bar",
              roomType: "bar",
              items: [
                { item: "Bar Counter (Front)", category: "millwork", unit: "EA", qty: 1, baseHours: 20, drawingRefs: ["A-102", "A-503"], notes: "Walnut base, brass footrail, drink rail" },
                { item: "Back Bar Cabinetry", category: "casework", unit: "LF", qty: 18, baseHours: 6, drawingRefs: ["A-102", "A-503"], notes: "Glass shelving, LED backlit, mirror back" },
                { item: "Bar Top — Onyx", category: "countertop", unit: "LF", qty: 22, baseHours: 8, drawingRefs: ["A-102", "A-503"], notes: "Backlit onyx slab, edge-lit LED strip, steel substrate" },
                { item: "Wine Display Cabinet", category: "specialty", unit: "EA", qty: 1, baseHours: 14, drawingRefs: ["A-102"], notes: "Temperature-controlled, glass doors, walnut frame, 120-bottle" },
              ],
            },
          ],
        },
        {
          level: "Level 2 — Suites",
          rooms: [
            {
              room: "Presidential Suite 201",
              roomType: "suite",
              items: [
                { item: "Master Closet System", category: "casework", unit: "EA", qty: 1, baseHours: 12, drawingRefs: ["A-201", "A-504"], notes: "Cedar-lined, LED motion-activated, velvet drawer inserts" },
                { item: "His & Hers Bathroom Vanity", category: "casework", unit: "EA", qty: 2, baseHours: 7, drawingRefs: ["A-202", "A-505"], notes: "Floating, walnut veneer, soft-close, undermount sinks" },
                { item: "Entry Console Table", category: "millwork", unit: "EA", qty: 1, baseHours: 8, drawingRefs: ["A-201"], notes: "Walnut with brass mirror frame and integrated lighting" },
                { item: "Minibar Cabinet", category: "casework", unit: "EA", qty: 1, baseHours: 6, drawingRefs: ["A-201"], notes: "Refrigerator cutout, glassware shelf, walnut" },
                { item: "Suite Trim Package", category: "trim", unit: "LS", qty: 1, baseHours: 12, drawingRefs: ["A-201", "A-202"], notes: "Crown, base, casing — walnut stain to match millwork" },
                { item: "Bathroom Countertop", category: "countertop", unit: "LF", qty: 12, baseHours: 6, drawingRefs: ["A-202", "A-505"], notes: "Calacatta marble, waterfall edges, undermount" },
              ],
            },
          ],
        },
        {
          level: "Level 3 — Event Space",
          rooms: [
            {
              room: "Grand Ballroom",
              roomType: "ballroom",
              items: [
                { item: "Acoustic Wall Panels", category: "millwork", unit: "SF", qty: 600, baseHours: 12, drawingRefs: ["A-301", "A-506"], notes: "Fabric-wrapped, NRC 0.85, decorative reveals" },
                { item: "Stage Front Trim", category: "trim", unit: "LF", qty: 120, baseHours: 4, drawingRefs: ["A-301"], notes: "Painted hardwood, conceals stage lighting" },
                { item: "AV Equipment Cabinet", category: "specialty", unit: "EA", qty: 2, baseHours: 8, drawingRefs: ["A-301", "A-507"], notes: "Ventilated, lockable, cable management, rack-mount" },
                { item: "Multi-Piece Crown Moulding", category: "trim", unit: "LF", qty: 200, baseHours: 12, drawingRefs: ["A-301"], notes: "3-piece build-up, cove lighting behind" },
                { item: "Coat Check Counter", category: "millwork", unit: "EA", qty: 1, baseHours: 6, drawingRefs: ["A-300"], notes: "Walnut top, brass rod system, ticket cubby" },
                { item: "Bar Extension Top", category: "countertop", unit: "LF", qty: 14, baseHours: 8, drawingRefs: ["A-300"], notes: "Quartz, undermount sink, ice well cutout" },
              ],
            },
          ],
        },
      ],
    } as ScopeData,
  },

  {
    id: "residential-reno",
    label: "Park Residence Kitchen & Bath",
    description: "Single-story residential renovation — 8 items in kitchen and master bath.",
    tag: "Residential",
    projectInfo: {
      firstName: "Lisa",
      lastName: "Park",
      email: "lisa.park@email.com",
      company: "Self (Homeowner)",
      projectName: "Park Residence Kitchen & Bath Renovation",
      role: "Owner / Developer",
    },
    scope: {
      projectType: "Residential — Custom Home Renovation",
      buildingLevels: 1,
      drawingTypesFound: ["Floor Plan", "Elevations", "Cabinet Layout"],
      detailingLevel: "Basic",
      detailingReason: "Basic hardware callouts, standard overlay door style, no complex reveals or veneer matching",
      totalItems: 8,
      totalBaseHours: 42,
      scopeSummary: {
        casework: { count: 4, hours: 22 },
        millwork: { count: 1, hours: 6 },
        trim: { count: 2, hours: 8 },
        countertop: { count: 1, hours: 6 },
      },
      projectCrux: "Single-story custom home kitchen and master bath renovation. Kitchen features painted maple Shaker cabinets with waterfall quartz island. Master bath includes a 72in floating walnut vanity and floor-to-ceiling linen tower. Straightforward scope with standard overlay construction.",
      keyRisks: [
        "Confirm existing wall conditions before final measurements — older home may have out-of-plumb walls",
        "Waterfall quartz island ends require precise miter cuts — coordinate template visit after framing",
      ],
      rfis: [
        { id: "RFI-001", subject: "Quartz countertop edge profile", description: "1.5in mitered edge called out but profile style (eased, beveled, ogee) not specified.", drawingRef: "A-302", priority: "Medium", discipline: "Millwork" },
        { id: "RFI-002", subject: "Cabinet paint color", description: "Painted maple Shaker specified but exact paint color/manufacturer not called out.", drawingRef: "A-301", priority: "Low", discipline: "Arch" },
      ],
      riskAnalysis: [
        { id: "RISK-001", title: "Existing wall conditions", description: "Older home renovation — walls may be out-of-plumb, affecting cabinet installation and scribe requirements.", severity: "Medium", category: "Constructability", mitigation: "Schedule pre-measurement site visit after demolition is complete. Budget 2-3 extra hours for scribing." },
        { id: "RISK-002", title: "Waterfall quartz miter joints", description: "Waterfall island ends require precision miter cuts. Any movement during installation can cause visible seam.", severity: "Medium", category: "Constructability", mitigation: "Template after island base is fully secured. Use adhesive with color-matched epoxy at seam." },
      ],
      projectReport: {
        executiveSummary: "Single-story residential kitchen and master bath renovation with standard painted maple Shaker cabinetry. Kitchen features waterfall quartz island as the primary design element. Master bath includes floating walnut vanity and floor-to-ceiling linen tower. Low complexity with straightforward scope and basic detailing requirements.",
        complexityRating: "Low",
        complexityFactors: ["Existing conditions", "Waterfall quartz miter"],
        drawingCoverage: { "Floor Plans": "Complete", "Elevations": "Complete", "Cabinet Layout": "Complete", "Sections": "Missing" },
        recommendations: ["Schedule site measurement after demo", "Confirm paint color before cabinet order", "Template quartz after island base is secured"],
      },
      levels: [
        {
          level: "Main Floor",
          rooms: [
            {
              room: "Kitchen",
              roomType: "kitchen",
              items: [
                { item: "Base Cabinets", category: "casework", unit: "LF", qty: 18, baseHours: 4, drawingRefs: ["A-101", "A-301"], notes: "Painted maple Shaker, soft-close Blum, pull-out trays" },
                { item: "Upper Cabinets", category: "casework", unit: "LF", qty: 14, baseHours: 3, drawingRefs: ["A-101", "A-301"], notes: "36in height, crown on top, adjustable shelves" },
                { item: "Kitchen Island", category: "casework", unit: "EA", qty: 1, baseHours: 8, drawingRefs: ["A-101", "A-301", "A-302"], notes: "Waterfall quartz ends, seating overhang, drawers + trash pullout" },
                { item: "Quartz Countertops", category: "countertop", unit: "SF", qty: 65, baseHours: 6, drawingRefs: ["A-101", "A-302"], notes: "White quartz, undermount sink cutout, 1.5in mitered edge" },
                { item: "Kitchen Base & Crown Trim", category: "trim", unit: "LF", qty: 60, baseHours: 4, drawingRefs: ["A-101"], notes: "Painted to match cabinets, light rail under uppers" },
              ],
            },
            {
              room: "Master Bathroom",
              roomType: "bathroom",
              items: [
                { item: "Double Vanity", category: "casework", unit: "EA", qty: 1, baseHours: 7, drawingRefs: ["A-102", "A-303"], notes: "72in floating, walnut veneer, soft-close, two undermount sinks" },
                { item: "Linen Tower", category: "millwork", unit: "EA", qty: 1, baseHours: 6, drawingRefs: ["A-102", "A-303"], notes: "Floor-to-ceiling, adjustable shelves, walnut to match vanity" },
                { item: "Bathroom Trim Package", category: "trim", unit: "LF", qty: 40, baseHours: 4, drawingRefs: ["A-102"], notes: "Moisture-rated MDF, painted white, base + casing" },
              ],
            },
          ],
        },
      ],
    } as ScopeData,
  },
];
