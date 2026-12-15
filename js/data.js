/*
  Everything on the site comes from this file.

  Add a project: copy one of the objects in `projects`, paste it at the top of
  the list and change the text. Links are optional; leave one as "" and it
  won't show.

  Wrap words in **double asterisks** to make them bold.
*/
window.PORTFOLIO = {
  // The top of the page: your name, the line in italics under it, and a short intro.
  name: "Haripal Deora",
  role: "Computational biologist and bioinformatician",
  // A short line above your name that links to Contact. Leave "" to hide it.
  status: "Graduating in December 2026 and open to bioinformatics roles",
  location: "Boston, MA",
  // A QR code beside the contact details on wide screens. It holds the
  // site's address, so make a new one (tools/make_qr.py) if that changes.
  contactQr: "assets/contact-qr.svg",

  // From this month on, these words are swapped in across the status line,
  // the intro and About, so the page never says "graduating" after you have.
  afterGraduation: {
    from: "Jan 2027",
    replace: [
      ["Graduating in December 2026 and open to", "MS in Bioinformatics, December 2026, and open to"],
      ["I graduate in December 2026", "I finished my MS in December 2026"],
    ],
  },

  intro:
    "I look for tumor antigens and tumor-reactive T cells in multiple myeloma using single-cell, " +
    "TCR and spatial proteomics data, and I build the reproducible pipelines that run that work.",

  // Numbered like the author line of a paper: superscripts after your name
  // and this list under the italic line. `goto` is the card each one opens.
  affiliations: [
    { name: "Dana-Farber Cancer Institute", place: "Boston, MA", goto: "xp-dana-farber-cancer-institute" },
    { name: "Broad Institute of MIT and Harvard", place: "Cambridge, MA", goto: "xp-broad-institute-of-mit-and-harvard" },
    { name: "Northeastern University", place: "Boston, MA", goto: "edu-northeastern-university" },
  ],

  // Figure 1 at the top: your toolkit drawn as a segmented tissue section.
  // Each tool becomes one cell. `at` is where the group sits in the picture
  // (0 to 1 across, 0 to 1 down). Add or remove tools freely.
  // The "Take the tour" button visits the groups in `stop` order and shows
  // each group's `story` (leave `story` out to skip a group in the tour).
  toolkit: [
    {
      name: "Genomics & RNA-seq",
      color: "#1f9d6a",
      at: [0.19, 0.75],
      tools: ["Bulk RNA-seq", "STAR", "Salmon", "Bowtie2", "BWA-MEM", "SAMtools", "GATK", "VarScan2", "FreeBayes", "DESeq2", "GSEA", "clusterProfiler", "FastQC", "MultiQC"],
      stop: 4,
      story: "My bulk RNA-seq pipeline (FastQC, STAR, DESeq2) found 1,000+ significant genes in colorectal cancer cells under Nutlin-3, and my variant-calling pipeline (BWA-MEM, GATK and a second caller) reached 100% sensitivity down to 5% allele frequency.",
    },
    {
      name: "Single-cell & TCR",
      color: "#1f7fc4",
      at: [0.18, 0.31],
      tools: ["scRNA-seq", "TCR-seq", "GLIPH2", "tcrdist3", "arcasHLA", "OLGA", "VDJdb", "Scanpy", "Seurat", "HLA genotyping"],
      stop: 1,
      story: "At Dana-Farber and the Broad I study T-cell receptors in multiple myeloma: 200,000+ TCRs from 203 patients, clustered by shared CDR3β motifs with GLIPH2, filtered against known viral TCRs and ranked by how likely they are to arise.",
    },
    {
      name: "ML & statistics",
      color: "#5b5fd6",
      at: [0.51, 0.76],
      tools: ["Python", "R", "SQL", "scikit-learn", "PCA", "UMAP", "Random forest", "Logistic regression", "ROC-AUC", "AlphaFold"],
      stop: 5,
      story: "I work in Python, R and SQL: PCA, UMAP and statistics to explore data, and random forests and ensembles to predict, as in my heart disease model on 50,000 records. I also screen protein structures with AlphaFold.",
    },
    {
      name: "Pipelines & cloud",
      color: "#d4582a",
      at: [0.82, 0.75],
      tools: ["Nextflow", "Snakemake", "Docker", "Singularity", "Conda", "Google Cloud", "HPC", "Bash", "Git"],
      stop: 6,
      story: "Everything runs as reproducible pipelines: Nextflow or Snakemake, packaged with Docker or Singularity, on Google Cloud (including HIPAA-protected patient data) or on HPC.",
    },
    {
      name: "Spatial proteomics",
      color: "#c98500",
      at: [0.82, 0.31],
      tools: ["Imaging mass cytometry", "Mesmer", "Otsu & Yen thresholding", "Feature extraction", "PhenoGraph", "Nimbus", "Cell-type annotation"],
      stop: 3,
      story: "I analyze imaging mass cytometry of tissue samples: Mesmer segmentation, image QC, single-cell feature extraction, PhenoGraph clustering, Nimbus and cell-type annotation. This figure is drawn the way that data looks.",
    },
    {
      name: "Tumor antigens",
      color: "#c2459e",
      at: [0.5, 0.29],
      tools: ["Tumor-vs-normal DE", "Pseudobulk", "Bayesian modeling", "GTEx filtering", "HLA binding", "Peptide prediction"],
      stop: 2,
      story: "I built a tumor-antigen discovery workflow: malignant versus normal plasma cells across 1.2M+ single cells, patient-level pseudobulk and Bayesian models, GTEx filtering of genes healthy tissues express, then peptide and HLA-binding prediction.",
    },
  ],

  // The About section: your photo and a few paragraphs in your own voice.
  photo: "assets/haripal-deora.jpg", // leave "" to hide the photo
  about: [
    "I work where immunology meets data. I started with a BSc and a postgraduate diploma in bioinformatics at CVM University in Gujarat, India, then came to Boston for an MS in Bioinformatics at Northeastern University. Today I analyze T-cell receptor repertoires, single-cell transcriptomes and spatial proteomics data at Dana-Farber Cancer Institute and the Broad Institute, looking for tumor-associated antigens and tumor-reactive T cells in multiple myeloma and its precursor conditions.",
    "I care about analyses that other people can trust and rerun, so I put as much work into reproducible pipelines on Google Cloud as into the biology. Beyond my research, I’ve built RNA-seq and variant-calling pipelines and screened protein structures with AlphaFold. I graduate in December 2026 and I’m always happy to connect about computational biology and bioinformatics roles.",
  ],

  links: {
    email: "deora.h@northeastern.edu",
    linkedin: "https://www.linkedin.com/in/haripal-deora-1484b0118/",
    github: "https://github.com/haripaldeora",
    resume: "", // e.g. "assets/Haripal_Deora_Resume.pdf" (put the PDF in assets/)
    source: "https://github.com/haripaldeora/Portfolio", // this site's code, linked in the footer
  },

  // Table 1 in About: my work in numbers, laid out like the General
  // Statistics table of a MultiQC report. Every number comes from the
  // Experience, Projects and Education entries below. `value` is the number
  // used for the bar (counts get a log scale, percentages a linear one),
  // `shown` is how it's written, and `goto` is the card it comes from.
  stats: [
    { sample: "Dana-Farber", metric: "Single cells screened", value: 1200000, shown: "1.2M+", goto: "xp-dana-farber-cancer-institute" },
    { sample: "Dana-Farber", metric: "TCRs clustered with GLIPH2", value: 200000, shown: "200,000+", goto: "xp-dana-farber-cancer-institute" },
    { sample: "Dana-Farber", metric: "Shared-motif TCR groups", value: 404, shown: "404+", goto: "xp-dana-farber-cancer-institute" },
    { sample: "Dana-Farber", metric: "Patients", value: 203, shown: "203", goto: "xp-dana-farber-cancer-institute" },
    { sample: "Heart disease models", metric: "Clinical records modeled", value: 50000, shown: "50,000", goto: "pj-heart-disease-prediction-with-machine-learning" },
    { sample: "RNA-seq pipeline", metric: "Significant genes (FDR < 0.05)", value: 1000, shown: "1,000+", goto: "pj-end-to-end-rna-seq-pipeline-colorectal-cancer-under-nutlin-3-treatment" },
    { sample: "RNA-seq pipeline", metric: "Enriched pathways", value: 20, shown: "20+", goto: "pj-end-to-end-rna-seq-pipeline-colorectal-cancer-under-nutlin-3-treatment" },
    { sample: "RNA-seq pipeline", metric: "Analysis time saved", value: 40, unit: "%", shown: "40%", goto: "pj-end-to-end-rna-seq-pipeline-colorectal-cancer-under-nutlin-3-treatment" },
    { sample: "Variant calling pipeline", metric: "On-target reads", value: 99, unit: "%", shown: "99%", goto: "pj-reproducible-ngs-variant-calling-and-genomic-analysis-pipeline" },
    { sample: "Variant calling pipeline", metric: "SNV/indel sensitivity at 5% VAF", value: 100, unit: "%", shown: "100%", goto: "pj-reproducible-ngs-variant-calling-and-genomic-analysis-pipeline" },
    { sample: "Northeastern MS", metric: "GPA", value: 3.83, max: 4, shown: "3.83 / 4.0", goto: "edu-northeastern-university" },
  ],

  // Experience cards. `logo` is an image in assets/logos/ (leave "" to show the
  // name instead). `tags` are the skill pills at the bottom of each card.
  // `short` is the name used in the skill network (Figure 2b).
  experience: [
    {
      role: "Bioinformatics Research Co-op, Computational Immunology",
      org: "Dana-Farber Cancer Institute",
      short: "Dana-Farber",
      team: "Ghobrial Lab",
      place: "Boston, MA",
      start: "Jul 2026",
      end: "Present",
      logo: "assets/logos/dana-farber.png",
      points: [
        "Built a tumor-associated antigen discovery workflow for multiple myeloma, screening **1.2M+ single cells** against normal tissue to find candidate immunotherapy targets.",
        "Clustered **200,000+ TCRs from 203 patients** with GLIPH2 into 404+ shared-motif groups, then filtered out virus-specific TCRs to rank tumor-reactive candidates.",
        "Analyzing spatial proteomics data from tissue samples, from cell segmentation (Mesmer) to PhenoGraph clustering and cell-type annotation.",
        "Running and maintaining reproducible pipelines on Google Cloud Platform for HIPAA-protected patient data.",
      ],
      tags: ["Tumor-associated antigens", "GLIPH2", "TCR-seq", "scRNA-seq", "Spatial proteomics", "GCP pipelines"],
      // Box 1 in the card's side panel: a schematic CDR3 motif (js/seqlogo.js).
      box: "cdr3",
    },
    {
      role: "Graduate Student (Research Affiliate)",
      org: "Broad Institute of MIT and Harvard",
      short: "Broad Institute",
      team: "Getz Lab",
      place: "Cambridge, MA",
      start: "Jul 2026",
      end: "Present",
      logo: "assets/logos/broad.png",
      points: [
        "Computational immunology research with Dana-Farber on TCR repertoires, single-cell transcriptomics and tumor-antigen discovery in multiple myeloma.",
      ],
      tags: ["TCR repertoire analysis", "Single-cell transcriptomics", "Multiple myeloma"],
    },
  ],

  // Project cards. `accent` tints the card. `figure` draws a small schematic
  // above the text: "volcano", "plddt", "roc" or "variants" (leave "" for none).
  // `short` is the name used in the skill network (Figure 2b).
  projects: [
    // Template for a new project (copy, paste above this line, fill in):
    // {
    //   title: "Project name",
    //   status: "In progress", // optional; delete the line when it's done
    //   context: "",            // optional, e.g. "Course project, Northeastern, 2026"
    //   accent: "#1f7fc4",
    //   figure: "",
    //   points: ["What you built.", "What you found, with numbers."],
    //   tools: ["Python", "Nextflow"],
    //   links: { code: "https://github.com/you/repo", demo: "", report: "" },
    // },
    {
      title: "End-to-end RNA-seq pipeline: colorectal cancer under Nutlin-3 treatment",
      short: "RNA-seq pipeline",
      accent: "#1f9d6a",
      figure: "volcano",
      points: [
        "Built an automated, reproducible RNA-seq pipeline for 10+ HCT116 colorectal cancer samples, covering quality control, rRNA removal, alignment and gene quantification, and cut analysis time by 40%.",
        "Ran differential expression with DESeq2, finding **1,000+ significant genes (FDR < 0.05)** and 20+ enriched biological pathways.",
      ],
      tools: ["Bash", "STAR", "FastQC", "MultiQC", "DESeq2", "Conda"],
      links: { code: "", demo: "", report: "" },
    },
    {
      title: "Protein structure prediction and developability screening with AlphaFold",
      short: "AlphaFold screening",
      accent: "#1f7fc4",
      figure: "plddt",
      points: [
        "Predicted 3D protein structures with AlphaFold, assessed structural confidence (pLDDT, PAE) and extracted developability features such as instability index, GRAVY score and hydrophobicity.",
        "Built a machine learning model that ranks protein candidates by predicted stability and structural reliability, using feature importance to find the main drivers of protein quality.",
      ],
      tools: ["AlphaFold", "Python", "Structural bioinformatics", "Machine learning"],
      links: { code: "", demo: "", report: "" },
    },
    {
      title: "Heart disease prediction with machine learning",
      short: "Heart disease models",
      accent: "#5b5fd6",
      figure: "roc",
      points: [
        "Built an end-to-end machine learning pipeline on a 50,000-record synthetic clinical dataset: preprocessing, feature engineering, scaling, PCA and exploratory analysis.",
        "Trained and compared logistic regression, decision tree, random forest and weighted ensemble models, using bagging to make individual-level risk predictions more stable.",
      ],
      tools: ["R", "PCA", "Random forest", "Ensemble learning"],
      links: { code: "https://github.com/haripaldeora/Heart-Disease-Prediction-Using-Machine-Learning", demo: "", report: "" },
    },
    {
      title: "Reproducible NGS variant calling and genomic analysis pipeline",
      short: "Variant calling pipeline",
      accent: "#d4582a",
      figure: "variants",
      points: [
        "Developed scalable, reproducible variant-calling workflows in Python, R, Bash and Nextflow, packaged with Docker and Singularity to run on cloud and HPC.",
        "Optimized BWA-MEM and GATK steps and added a dual-caller strategy (GATK plus VarScan2/FreeBayes), reaching **99% on-target reads** and **100% SNV/indel detection sensitivity down to 5% allele frequency**.",
      ],
      tools: ["Nextflow", "Docker", "GATK", "BWA-MEM", "Python", "R", "Bash"],
      links: { code: "", demo: "", report: "" },
    },
  ],

  // Figure 2 in Skills: how the tools fit together, drawn as a transit map.
  // Each line is one kind of data; its stops are the tools that data passes
  // through, in order, each with a few words on what it does there.
  // Two lines next to each other that start with the same stops share them,
  // and two lines next to each other with the same `to` meet at the end.
  // `samples` names the made-up samples that flow through the live map
  // (e.g. patient_042); it changes nothing else.
  skillMap: [
    {
      name: "TCR repertoires",
      color: "#1f7fc4",
      from: "TCR sequences",
      to: "Immunotherapy targets",
      note: "200,000+ TCRs from 203 patients, narrowed down to candidate tumor-reactive TCRs. Dana-Farber and Broad.",
      samples: { name: "patient", count: 203 },
      stops: [
        ["GLIPH2", "Groups TCRs that share CDR3β motifs"],
        ["VDJdb", "Filters out TCRs with known viral targets"],
        ["arcasHLA", "Calls each patient’s HLA genotype"],
        ["OLGA", "Ranks candidates by generation probability"],
      ],
    },
    {
      name: "Tumor antigens",
      color: "#c2459e",
      from: "Single cells",
      to: "Immunotherapy targets",
      note: "Genes that myeloma cells express and healthy tissues don’t, from 1.2M+ single cells. Dana-Farber.",
      samples: { name: "patient", count: 203 },
      stops: [
        ["Tumor-vs-normal DE", "Compares malignant and normal plasma cells"],
        ["Pseudobulk", "Tests at the patient level, not the cell level"],
        ["Bayesian modeling", "Models gene expression with its uncertainty"],
        ["GTEx filtering", "Drops genes that healthy tissues express"],
        ["Peptide prediction", "Finds peptides a tumor cell could present"],
        ["HLA binding", "Checks which peptides fit the patient’s HLA"],
      ],
    },
    {
      name: "Spatial proteomics",
      color: "#c98500",
      from: "IMC images",
      to: "Cell states",
      note: "Imaging mass cytometry of tissue samples, from raw pixels to annotated cell types. Dana-Farber.",
      samples: { name: "roi", count: 48 },
      stops: [
        ["Mesmer", "Segments every cell in the image"],
        ["Thresholding", "Image QC with Otsu, Yen and Triangle"],
        ["Feature extraction", "Measures each cell’s markers and shape"],
        ["PhenoGraph", "Clusters cells with similar profiles"],
        ["Nimbus", "Predicts which proteins each cell expresses"],
        ["Cell-type annotation", "Names the cell types"],
      ],
    },
    {
      name: "Bulk RNA-seq",
      color: "#1f9d6a",
      from: "Sequencing reads",
      to: "Pathways",
      note: "HCT116 colorectal cancer cells under Nutlin-3: 1,000+ significant genes and 20+ enriched pathways. RNA-seq project.",
      samples: { name: "HCT116", count: 12 },
      stops: [
        ["FastQC", "Checks read quality"],
        ["MultiQC", "Gathers QC into one report"],
        ["STAR", "Aligns reads to the genome"],
        ["DESeq2", "Finds differentially expressed genes"],
        ["GSEA", "Tests gene sets for enrichment"],
        ["clusterProfiler", "Maps genes to enriched pathways"],
      ],
    },
    {
      name: "Variant calling",
      color: "#d4582a",
      from: "Sequencing reads",
      to: "SNVs and indels",
      note: "A Nextflow and Docker pipeline with 99% on-target reads and 100% sensitivity down to 5% allele frequency. Variant calling project.",
      samples: { name: "sample", count: 24 },
      stops: [
        ["FastQC", "Checks read quality"],
        ["MultiQC", "Gathers QC into one report"],
        ["BWA-MEM", "Aligns DNA reads to the genome"],
        ["GATK", "Calls SNVs and indels"],
        ["VarScan2", "Second caller, catches low-frequency variants"],
        ["FreeBayes", "Alternative second caller"],
      ],
    },
    {
      name: "Machine learning",
      color: "#5b5fd6",
      from: "Clinical records",
      to: "Risk predictions",
      note: "50,000 synthetic clinical records and four models compared, in R. Heart disease project.",
      samples: { name: "fold", count: 5 },
      stops: [
        ["Feature engineering", "Cleans, builds and scales the inputs"],
        ["PCA", "Reduces dimensions and shows structure"],
        ["Logistic regression", "A simple, interpretable baseline"],
        ["Random forest", "Many trees, bagged for stability"],
        ["Ensemble", "Weights the models together"],
        ["ROC-AUC", "Compares the models"],
      ],
    },
  ],

  // Figure 2b, every skill as a network (js/skillnet.js). Each area is a
  // cluster coloured with its `color` (the same as its line on the map), and
  // its `branches` keep related tools next to each other. An item can be a
  // name, or { name, short } where `short` is the label drawn in the network
  // when the full name is long (the full name shows when someone points at
  // it). Skills that are stops on the map are joined in the order of the
  // line, and skills that a role or project above mentions are joined to it.
  skills: [
    {
      group: "Single-cell and immunology",
      color: "#1f7fc4",
      branches: [
        { name: "Single-cell", items: ["scRNA-seq", "Scanpy", "Seurat"] },
        { name: "TCR", items: ["TCR-seq", { name: "TCR repertoire analysis", short: "Repertoire analysis" }, "GLIPH2", "VDJdb", "tcrdist3", "OLGA"] },
        { name: "HLA", items: ["arcasHLA", "HLA genotyping"] },
      ],
    },
    {
      group: "Tumor antigen discovery",
      color: "#c2459e",
      branches: [
        { name: "Expression filtering", items: ["Tumor-vs-normal DE", "Pseudobulk analysis", "Bayesian modeling", "GTEx filtering"] },
        { name: "Peptides", items: ["Peptide prediction", { name: "HLA binding prediction", short: "HLA binding" }] },
      ],
    },
    {
      group: "Spatial proteomics and image analysis",
      color: "#c98500",
      branches: [
        {
          name: "Image processing",
          items: [
            { name: "Imaging mass cytometry (IMC)", short: "IMC" },
            { name: "Mesmer cell segmentation", short: "Mesmer" },
            { name: "Image thresholding (Otsu, Yen, Triangle)", short: "Image thresholding" },
          ],
        },
        {
          name: "Cell phenotyping",
          items: [{ name: "Single-cell feature extraction", short: "Feature extraction" }, { name: "PhenoGraph clustering", short: "PhenoGraph" }, "Nimbus", "Cell-type annotation"],
        },
      ],
    },
    {
      group: "NGS and genomic data analysis",
      color: "#1f9d6a",
      branches: [
        { name: "Quality control", items: ["FastQC", "MultiQC"] },
        { name: "Alignment", items: ["STAR", "Salmon", "Bowtie2", "BWA-MEM", "SAMtools"] },
        { name: "Variants", items: ["WGS variant calling", "GATK", "VarScan2", "FreeBayes"] },
        { name: "Expression", items: ["Bulk RNA-seq", { name: "Differential gene expression", short: "DGE analysis" }, "DESeq2"] },
        { name: "Gene function", items: ["Gene annotation", "GSEA", "clusterProfiler"] },
      ],
    },
    {
      group: "Programming, data science and ML",
      color: "#5b5fd6",
      branches: [
        { name: "Code and tools", items: [{ name: "Python (pandas, NumPy, scikit-learn)", short: "Python" }, "R", "Bash", "SQL", "Linux", "Git/GitHub"] },
        { name: "Plotting", items: ["Matplotlib", "Seaborn", "Plotly", "ggplot2"] },
        { name: "Machine learning", items: ["PCA", "UMAP", "Feature engineering", "Logistic regression", "Random forest", "Decision trees", "Ensemble learning", "ROC-AUC"] },
      ],
    },
    {
      group: "Pipelines, cloud and databases",
      color: "#d4582a",
      branches: [
        { name: "Workflows", items: ["Nextflow", "Snakemake", "Workflow automation", "Data integration"] },
        { name: "Compute", items: ["Docker", "Singularity", "Conda", "GCP", "HPC"] },
        { name: "Databases", items: ["Ensembl", "NCBI", "UniProt", "Gene Ontology", "KEGG", "Reactome", "BioMart", "BLAST"] },
      ],
    },
  ],

  // Education cards, in the same style as Experience. `logo` can be one image or a
  // list (they take turns); `accent` is a brand colour that tints the card.
  education: [
    {
      degree: "MS, Bioinformatics",
      school: "Northeastern University",
      // Several logos take turns in the box, flipping when someone points at the card.
      logo: ["assets/logos/northeastern-n.png", "assets/logos/northeastern-seal.png", "assets/logos/northeastern-husky.png"],
      accent: "#d41b2c", // Northeastern red, tints the card
      place: "Boston, MA, USA",
      start: "Sep 2024",
      end: "Dec 2026",
      gpa: "3.83 / 4.0",
      courses: ["Programming in Bioinformatics (Python)", "Computational Methods in Bioinformatics I", "Biostatistics (R)", "Genomics in Bioinformatics", "Data Mining", "Machine Learning", "Transcriptomics in Bioinformatics", "Omics"],
    },
    {
      degree: "Postgraduate Diploma, Bioinformatics",
      school: "CVM University",
      logo: "assets/logos/cvm.png",
      accent: "#187ca8", // CVM blue
      place: "Anand, Gujarat, India",
      start: "May 2023",
      end: "Jun 2024",
      gpa: "3.70 / 4.0",
    },
    {
      degree: "BSc, Bioinformatics",
      school: "CVM University",
      logo: "assets/logos/cvm.png",
      accent: "#187ca8", // CVM blue
      place: "Anand, Gujarat, India",
      start: "Jul 2020",
      end: "Apr 2023",
      gpa: "3.63 / 4.0",
    },
  ],
};
