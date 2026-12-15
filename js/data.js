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
  location: "Boston, MA",

  intro:
    "I look for tumor antigens and tumor-reactive T cells in multiple myeloma using single-cell, " +
    "TCR and spatial proteomics data, and I build the reproducible pipelines that run that work. " +
    "Currently a bioinformatics research co-op at Dana-Farber Cancer Institute, a research affiliate " +
    "at the Broad Institute, and an MS Bioinformatics student at Northeastern University.",

  // Figure 1 at the top: your toolkit drawn as a segmented tissue section.
  // Each tool becomes one cell. `at` is where the group sits in the picture
  // (0 to 1 across, 0 to 1 down). Add or remove tools freely.
  toolkit: [
    {
      name: "Genomics & RNA-seq",
      color: "#1f9d6a",
      at: [0.19, 0.75],
      tools: ["Bulk RNA-seq", "STAR", "Salmon", "Bowtie2", "BWA-MEM", "SAMtools", "GATK", "VarScan2", "FreeBayes", "DESeq2", "GSEA", "clusterProfiler", "FastQC", "MultiQC"],
    },
    {
      name: "Single-cell & TCR",
      color: "#1f7fc4",
      at: [0.18, 0.31],
      tools: ["scRNA-seq", "TCR-seq", "GLIPH2", "tcrdist3", "arcasHLA", "OLGA", "VDJdb", "Scanpy", "Seurat", "HLA genotyping"],
    },
    {
      name: "ML & statistics",
      color: "#5b5fd6",
      at: [0.51, 0.76],
      tools: ["Python", "R", "SQL", "scikit-learn", "PCA", "UMAP", "Random forest", "Logistic regression", "ROC-AUC", "AlphaFold"],
    },
    {
      name: "Pipelines & cloud",
      color: "#d4582a",
      at: [0.82, 0.75],
      tools: ["Nextflow", "Snakemake", "Docker", "Singularity", "Conda", "Google Cloud", "HPC", "Bash", "Git"],
    },
    {
      name: "Spatial proteomics",
      color: "#c98500",
      at: [0.82, 0.31],
      tools: ["Imaging mass cytometry", "Mesmer", "Otsu & Yen thresholding", "Feature extraction", "PhenoGraph", "Nimbus", "Cell-type annotation"],
    },
    {
      name: "Tumor antigens",
      color: "#c2459e",
      at: [0.5, 0.29],
      tools: ["Tumor-vs-normal DE", "Pseudobulk", "Bayesian modeling", "GTEx filtering", "HLA binding", "Peptide prediction"],
    },
  ],

  // The About section: your photo and a few paragraphs in your own voice.
  photo: "assets/haripal-deora.jpg", // leave "" to hide the photo
  about: [
    "I work where immunology meets data. I started with a BSc and a postgraduate diploma in bioinformatics at CVM University in Gujarat, India, then came to Boston for an MS in Bioinformatics at Northeastern University. Today I analyze T-cell receptor repertoires, single-cell transcriptomes and spatial proteomics data at Dana-Farber Cancer Institute and the Broad Institute, looking for tumor-associated antigens and tumor-reactive T cells in multiple myeloma and its precursor conditions.",
    "I care about analyses that other people can trust and rerun, so I put as much work into reproducible pipelines on Google Cloud as into the biology. Beyond my research, I've built RNA-seq and variant-calling pipelines and screened protein structures with AlphaFold. I graduate in December 2026 and I'm always happy to connect about computational biology and bioinformatics roles.",
  ],

  links: {
    email: "deora.h@northeastern.edu",
    linkedin: "https://www.linkedin.com/in/haripal-deora-1484b0118/",
    github: "https://github.com/haripaldeora",
    resume: "", // e.g. "assets/Haripal_Deora_Resume.pdf" (put the PDF in assets/)
  },

  // Experience cards. `logo` is an image in assets/logos/ (leave "" to show the
  // name instead). `tags` are the skill pills at the bottom of each card.
  experience: [
    {
      role: "Bioinformatics Research Co-op, Computational Immunology",
      org: "Dana-Farber Cancer Institute",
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
    },
    {
      role: "Graduate Student (Research Affiliate)",
      org: "Broad Institute of MIT and Harvard",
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

  projects: [
    // Template for a new project (copy, paste above this line, fill in):
    // {
    //   title: "Project name",
    //   status: "In progress", // optional; delete the line when it's done
    //   context: "",            // optional, e.g. "Course project, Northeastern, 2026"
    //   points: ["What you built.", "What you found, with numbers."],
    //   tools: ["Python", "Nextflow"],
    //   links: { code: "https://github.com/you/repo", demo: "", report: "" },
    // },
    {
      title: "End-to-end RNA-seq pipeline: colorectal cancer under Nutlin-3 treatment",
      points: [
        "Built an automated, reproducible RNA-seq pipeline for 10+ HCT116 colorectal cancer samples, covering quality control, rRNA removal, alignment and gene quantification, and cut analysis time by 40%.",
        "Ran differential expression with DESeq2, finding **1,000+ significant genes (FDR < 0.05)** and 20+ enriched biological pathways.",
      ],
      tools: ["Bash", "STAR", "FastQC", "MultiQC", "DESeq2", "Conda"],
      links: { code: "", demo: "", report: "" },
    },
    {
      title: "Protein structure prediction and developability screening with AlphaFold",
      points: [
        "Predicted 3D protein structures with AlphaFold, assessed structural confidence (pLDDT, PAE) and extracted developability features such as instability index, GRAVY score and hydrophobicity.",
        "Built a machine learning model that ranks protein candidates by predicted stability and structural reliability, using feature importance to find the main drivers of protein quality.",
      ],
      tools: ["AlphaFold", "Python", "Structural bioinformatics", "Machine learning"],
      links: { code: "", demo: "", report: "" },
    },
    {
      title: "Heart disease prediction with machine learning",
      points: [
        "Built an end-to-end machine learning pipeline on a 50,000-record synthetic clinical dataset: preprocessing, feature engineering, scaling, PCA and exploratory analysis.",
        "Trained and compared logistic regression, decision tree, random forest and weighted ensemble models, using bagging to make individual-level risk predictions more stable.",
      ],
      tools: ["R", "PCA", "Random forest", "Ensemble learning"],
      links: { code: "https://github.com/haripaldeora/Heart-Disease-Prediction-Using-Machine-Learning", demo: "", report: "" },
    },
    {
      title: "Reproducible NGS variant calling and genomic analysis pipeline",
      points: [
        "Developed scalable, reproducible variant-calling workflows in Python, R, Bash and Nextflow, packaged with Docker and Singularity to run on cloud and HPC.",
        "Optimized BWA-MEM and GATK steps and added a dual-caller strategy (GATK plus VarScan2/FreeBayes), reaching **99% on-target reads** and **100% SNV/indel detection sensitivity down to 5% allele frequency**.",
      ],
      tools: ["Nextflow", "Docker", "GATK", "BWA-MEM", "Python", "R", "Bash"],
      links: { code: "", demo: "", report: "" },
    },
  ],

  skills: [
    {
      group: "Programming, data science and ML",
      items: ["Python (pandas, NumPy, scikit-learn)", "R", "Bash", "SQL", "Linux", "Git/GitHub", "Matplotlib", "Seaborn", "Plotly", "ggplot2", "PCA", "UMAP", "Logistic regression", "Random forest", "Decision trees", "ROC-AUC"],
    },
    {
      group: "Single-cell and immunology",
      items: ["scRNA-seq", "TCR-seq", "TCR repertoire analysis", "GLIPH2", "tcrdist3", "arcasHLA", "OLGA", "HLA genotyping", "Scanpy", "Seurat"],
    },
    {
      group: "Spatial proteomics and image analysis",
      items: ["Imaging mass cytometry (IMC)", "Mesmer cell segmentation", "Image thresholding (Otsu, Yen, Triangle)", "Single-cell feature extraction", "PhenoGraph clustering", "Nimbus", "Cell-type annotation"],
    },
    {
      group: "NGS and genomic data analysis",
      items: ["Bulk RNA-seq", "Differential gene expression", "Gene annotation", "WGS variant calling", "FastQC", "MultiQC", "STAR", "Salmon", "Bowtie2", "BWA-MEM", "SAMtools", "GATK", "VarScan2", "FreeBayes", "DESeq2", "GSEA", "clusterProfiler"],
    },
    {
      group: "Pipelines, cloud and databases",
      items: ["Nextflow", "Snakemake", "Docker", "Singularity", "Conda", "GCP", "HPC", "Workflow automation", "Data integration", "VDJdb", "Ensembl", "NCBI", "UniProt", "Gene Ontology", "KEGG", "Reactome", "BioMart", "BLAST"],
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
