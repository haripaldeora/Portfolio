/*
  Everything on the site comes from this file.

  Add a project: copy one of the objects in `projects`, paste it at the top of
  the list and change the text. Links are optional; leave one as "" and it
  won't show.

  Wrap words in **double asterisks** to make them bold.
*/
window.PORTFOLIO = {
  name: "Haripal Deora",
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

  // The sequence logo at the top. Each column lists residue frequencies that
  // add up to 1. The most frequent residue sits on top, so the top row spells
  // HARIPAL. Column height is the information content in bits.
  logo: [
    { H: 0.86, Y: 0.08, N: 0.06 },
    { A: 0.62, S: 0.22, G: 0.16 },
    { R: 0.78, K: 0.22 },
    { I: 0.58, V: 0.27, L: 0.15 },
    { P: 0.94, A: 0.06 },
    { A: 0.55, T: 0.25, S: 0.2 },
    { L: 0.66, M: 0.18, F: 0.16 },
  ],

  experience: [
    {
      role: "Bioinformatics Research Co-op, Computational Immunology",
      org: "Dana-Farber Cancer Institute",
      team: "Ghobrial Lab",
      place: "Boston, MA",
      start: "Jul 2026",
      end: "Present",
      points: [
        "Built a **tumor-associated antigen (TAA) and biomarker discovery workflow** for multiple myeloma and its precursor conditions (MGUS, SMM), integrating scRNA-seq, TCR and HLA data to prioritize candidate immunotherapy targets.",
        "Identified candidate TAAs from **1.2M+ single cells and 37,000+ genes** using tumor-versus-normal differential expression of malignant and normal plasma cells, patient-level pseudobulk analysis, Bayesian gene-expression modeling and GTEx normal-tissue filtering.",
        "Analyzed **200,000+ TCR sequences from 203 patients** with GLIPH2, identifying **404+ TCR similarity clusters across 179 patients** based on shared CDR3β motifs.",
        "Filtered TCRs with known viral specificities (CMV, EBV, influenza, SARS-CoV-2) using VDJdb and vdjmatch, integrated HLA genotypes from arcasHLA, and ranked candidate tumor-reactive TCRs by generation probability (OLGA).",
        "Run **spatial proteomics analysis** of tissue samples: Mesmer cell segmentation, image QC, single-cell feature extraction, PhenoGraph clustering, Nimbus-based protein expression prediction and cell-type annotation to characterize cell states and heterogeneity.",
        "Built reproducible, scalable workflows on **Google Cloud Platform** with JSON/YAML configs for HIPAA-protected patient data, supporting downstream peptide prediction and HLA-binding analysis.",
      ],
    },
    {
      role: "Graduate Student (Research Affiliate)",
      org: "Broad Institute of MIT and Harvard",
      team: "Getz Lab",
      place: "Cambridge, MA",
      start: "Jul 2026",
      end: "Present",
      points: [
        "Collaborative computational immunology research with Dana-Farber Cancer Institute, focused on TCR repertoire analysis, single-cell transcriptomics and tumor-antigen discovery in multiple myeloma.",
      ],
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
