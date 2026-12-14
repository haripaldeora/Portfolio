/*
  Everything on the site comes from this file.

  Add a project: copy one of the objects in `projects`, paste it at the top of
  the list and change the text. Links are optional; leave one as "" and it
  won't show.

  Wrap words in **double asterisks** to make them bold.
*/
window.PORTFOLIO = {
  // The top of the page: your name, your title, and one line on what you work on.
  name: "Haripal Deora",
  role: "Computational Biologist",
  focus: "Bioinformatics, single-cell genomics and computational immunology",
  photo: "assets/haripal-deora.jpg", // leave "" to hide the photo
  location: "Boston, MA",

  intro:
    "I'm a bioinformatics MS student at Northeastern University, graduating in December 2026. " +
    "At Dana-Farber Cancer Institute and the Broad Institute, I analyze T-cell receptor repertoires, " +
    "single-cell transcriptomes and spatial proteomics data to find tumor antigens in multiple myeloma.",

  links: {
    email: "deora.h@northeastern.edu",
    linkedin: "https://www.linkedin.com/in/haripal-deora-1484b0118/",
    github: "https://github.com/haripaldeora",
    resume: "", // e.g. "assets/Haripal_Deora_Resume.pdf" (put the PDF in assets/)
  },

  // Research cards. `logo` is an image in assets/logos/ (leave "" to show the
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

  education: [
    {
      degree: "MS, Bioinformatics",
      school: "Northeastern University",
      place: "Boston, MA, USA",
      start: "Sep 2024",
      end: "Dec 2026",
      gpa: "3.83 / 4.0",
      courses: ["Programming in Bioinformatics (Python)", "Computational Methods in Bioinformatics I", "Biostatistics (R)", "Genomics in Bioinformatics", "Data Mining", "Machine Learning", "Transcriptomics in Bioinformatics", "Omics"],
    },
    {
      degree: "Postgraduate Diploma, Bioinformatics",
      school: "CVM University",
      place: "Anand, Gujarat, India",
      start: "May 2023",
      end: "Jun 2024",
      gpa: "3.70 / 4.0",
    },
    {
      degree: "BSc, Bioinformatics",
      school: "CVM University",
      place: "Anand, Gujarat, India",
      start: "Jul 2020",
      end: "Apr 2023",
      gpa: "3.63 / 4.0",
    },
  ],
};
