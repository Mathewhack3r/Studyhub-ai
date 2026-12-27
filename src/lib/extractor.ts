/// <reference types="vite/client" />
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';
import { SupportedFileType } from '../types';

// Bundle the worker from the installed package so it is served from our own site
// and always matches the pdf.js version in use. The legacy build includes polyfills
// for browsers that lack the newest JavaScript features.
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractedDocumentResult {
  text: string;
  wordCount: number;
  fileType: SupportedFileType;
  fileName: string;
  fileSizeBytes: number;
}

export async function extractTextFromFile(file: File): Promise<ExtractedDocumentResult> {
  const fileName = file.name;
  const fileSizeBytes = file.size;
  const extension = fileName.split('.').pop()?.toLowerCase() || '';

  if (fileSizeBytes > 15 * 1024 * 1024) {
    throw new Error('File size exceeds the 15MB limit. Please upload a smaller document.');
  }

  if (extension === 'txt') {
    const text = await file.text();
    const cleanText = text.trim();
    if (!cleanText) {
      throw new Error('The text file appears to be empty.');
    }
    const wordCount = cleanText.split(/\s+/).filter(Boolean).length;
    return {
      text: cleanText,
      wordCount,
      fileType: 'txt',
      fileName,
      fileSizeBytes,
    };
  }

  if (extension === 'docx') {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      const text = result.value.trim();
      if (!text) {
        throw new Error('Could not extract readable text from this DOCX document.');
      }
      const wordCount = text.split(/\s+/).filter(Boolean).length;
      return {
        text,
        wordCount,
        fileType: 'docx',
        fileName,
        fileSizeBytes,
      };
    } catch (err: any) {
      console.warn('Client-side docx extraction failed, trying server fallback:', err);
      return await fallbackServerExtraction(file, 'docx');
    }
  }

  if (extension === 'pdf') {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
      const pdf = await loadingTask.promise;
      const numPages = pdf.numPages;

      let fullText = '';
      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageStrings = textContent.items
          .map((item: any) => ('str' in item ? item.str : ''))
          .join(' ');
        fullText += `--- Page ${i} ---\n` + pageStrings + '\n\n';
      }

      const cleanText = fullText.trim();
      if (!cleanText || cleanText.replace(/--- Page \d+ ---/g, '').trim().length < 20) {
        throw new Error('Could not find readable text in this PDF. It may contain only scanned images or be password protected.');
      }

      const wordCount = cleanText.split(/\s+/).filter(Boolean).length;
      return {
        text: cleanText,
        wordCount,
        fileType: 'pdf',
        fileName,
        fileSizeBytes,
      };
    } catch (err: any) {
      console.error('PDF extraction error:', err);
      throw new Error(err.message || 'Failed to extract text from PDF.');
    }
  }

  throw new Error(`Unsupported file type (.${extension}). Please upload a PDF, DOCX, or TXT file.`);
}

async function fallbackServerExtraction(file: File, fileType: SupportedFileType): Promise<ExtractedDocumentResult> {
  const arrayBuffer = await file.arrayBuffer();
  const base64 = btoa(
    new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
  );

  const response = await fetch('/api/extract-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileBase64: base64,
      fileType,
      fileName: file.name,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || 'Server extraction failed.');
  }

  const data = await response.json();
  return {
    text: data.text,
    wordCount: data.wordCount,
    fileType,
    fileName: file.name,
    fileSizeBytes: file.size,
  };
}

// Pre-seeded academic sample materials for fast student demonstration
export const SAMPLE_STUDY_MATERIALS = [
  {
    title: 'Cell Biology: Mitosis & Meiosis (Lecture Notes)',
    fileName: 'bio_101_cell_division_notes.txt',
    fileType: 'txt' as SupportedFileType,
    text: `BIO 101: Principles of Cell Biology & Genetics
Lecture 4: Cellular Reproduction, Mitosis and Meiosis

1. Introduction to Cellular Division
Cell division is the biological process by which a parent cell divides into two or more daughter cells. It is essential for growth, tissue repair, and reproduction in all living organisms. In eukaryotic organisms, there are two distinct mechanisms of cell division: Mitosis (for somatic growth and asexual reproduction) and Meiosis (for gametogenesis and sexual reproduction).

2. The Eukaryotic Cell Cycle
The cell cycle consists of two major phases:
A. Interphase (approx. 90% of the cell cycle time):
   - G1 Phase (First Gap): Cell growth, metabolic activity, protein synthesis, and organelle replication.
   - S Phase (Synthesis): Exact duplication and replication of nuclear DNA (chromosomes).
   - G2 Phase (Second Gap): Final preparations for division, synthesis of tubulin for mitotic spindle assembly, and error-checking checkpoints.
B. M Phase (Mitotic Phase): Karyokinesis (nuclear division) followed by Cytokinesis (cytoplasmic division).

3. Stages of Mitosis
Mitosis produces two genetically identical diploid daughter cells (2n) from a single diploid parent cell.
- Prophase: Chromatin condenses into visible paired sister chromatids joined at the centromere. The nucleolus disappears, and the mitotic spindle fibers begin to form from centrosomes.
- Prometaphase: The nuclear envelope breaks down. Kinetochores develop on centromeres, attaching chromosomes to spindle microtubules.
- Metaphase: Chromosomes align along the equatorial plane (the metaphase plate). The M-checkpoint verifies spindle attachment before proceeding.
- Anaphase: Sister chromatids separate synchronously at the centromere and are pulled toward opposite poles of the cell by shortening kinetochore microtubules.
- Telophase: Chromatids reach opposite poles and decondense back into diffuse chromatin. New nuclear envelopes reform around each set of daughter nuclei.

4. Cytokinesis
- In Animal Cells: Cytokinesis occurs through a cleavage furrow formed by a contractile ring of actin and myosin microfilaments pinching the plasma membrane inward.
- In Plant Cells: Because of the rigid cellulose cell wall, vesicles from the Golgi apparatus coalesce at the center to construct a cell plate, which eventually fuses with the lateral cell walls.

5. Meiosis and Genetic Variation
Meiosis consists of two successive divisions (Meiosis I and Meiosis II), reducing chromosome number by half to produce four genetically distinct haploid gametes (n).
- Key events in Meiosis I:
  - Synapsis & Crossing Over (Prophase I): Homologous chromosomes pair up to form tetrads. Non-sister chromatids exchange genetic segments at chiasmata, producing recombinant chromosomes.
  - Independent Assortment (Metaphase I): Random orientation of maternal and paternal homologous pairs along the metaphase plate creates 2^n possible combinations.
- Meiosis II: Separation of sister chromatids, similar in mechanics to mitosis.

6. Comparison Summary
- Mitosis: 1 division, 2 diploid daughter cells, genetically identical, occurs in somatic cells.
- Meiosis: 2 divisions, 4 haploid daughter cells, genetically diverse, occurs in germline cells to create gametes (sperm and ova).`,
  },
  {
    title: 'Macroeconomics: Monetary & Fiscal Policy',
    fileName: 'macroeconomics_lecture_fiscal_monetary.txt',
    fileType: 'txt' as SupportedFileType,
    text: `Department of Economics - ECO 202: Intermediate Macroeconomics
Topic: Stabilization Policies: Monetary and Fiscal Tools in Developing & Global Economies

1. Core Objectives of Macroeconomic Policy
Governments and central banks aim to maintain macroeconomic stability through four primary targets:
a) Sustained economic growth (measured by real GDP expansion).
b) Price stability (low and predictable inflation rates).
c) Full employment (minimizing cyclical unemployment).
d) Balance of payments equilibrium and currency stability.

2. Monetary Policy (Central Bank Operations)
Monetary policy refers to actions taken by the nation's central bank (e.g., Central Bank of Nigeria, Federal Reserve) to regulate the money supply, credit availability, and interest rates.

Tools of Monetary Policy:
- Open Market Operations (OMO): The purchase or sale of government securities in financial markets. Buying bonds injects liquidity (expansionary); selling bonds withdraws liquidity (contractionary).
- Monetary Policy Rate (MPR / Discount Rate): The benchmark interest rate at which commercial banks borrow short-term funds from the central bank. Raising the rate increases borrowing costs across the economy, slowing down inflationary credit expansion.
- Cash Reserve Ratio (CRR): The mandatory percentage of total customer deposits that commercial banks must keep in reserve at the central bank. Higher reserve requirements restrict commercial loan creation.

Monetary Transmission Mechanism:
Change in Policy Rate -> Commercial Bank Lending Rates -> Business Investment & Consumer Spending -> Aggregate Demand -> Output & Price Level.

3. Fiscal Policy (Government Budget Operations)
Fiscal policy involves government decisions regarding taxation and government spending (capital and recurrent expenditures) to influence aggregate demand (AD).

Types of Fiscal Policy:
- Expansionary Fiscal Policy: Used during economic recessions or downturns. Involves increasing government spending (G) and/or cutting taxes (T) to boost disposable income and shift aggregate demand to the right.
- Contractionary Fiscal Policy: Used during inflationary overheating. Involves cutting government expenditures and raising taxes to dampen excess aggregate demand.

4. The Keynesian Multiplier Effect
An initial injection of government spending yields a greater final increase in national income through recursive rounds of consumer spending.
Fiscal Multiplier = 1 / (1 - Marginal Propensity to Consume) = 1 / MPS.
If MPC = 0.8, the government expenditure multiplier is 5 (every 1 Naira spent generates 5 Naira in total equilibrium GDP).

5. Policy Lags and Implementation Dilemmas
- Recognition Lag: Time required to detect economic turning points from statistical data.
- Implementation / Legislative Lag: Time required for parliament or executive bodies to approve fiscal budgets (longer for fiscal policy than monetary policy).
- Impact Lag: Time required for interest rate changes or infrastructure spending to propagate through the real economy.`,
  },
  {
    title: 'Computer Science: Operating Systems & Process Scheduling',
    fileName: 'cs_301_os_process_scheduling.txt',
    fileType: 'txt' as SupportedFileType,
    text: `Department of Computer Science & Engineering - CSC 301
Topic: Operating Systems: CPU Scheduling Algorithms & Concurrency Control

1. Process Concepts & States
A process is a program in execution. It includes the program code (text section), current activity (program counter, processor registers), process stack (temporary data like function parameters, return addresses), and data section (global variables).

Five-State Process Model:
- New: The process is being created.
- Ready: The process is in main memory waiting to be assigned to a CPU core.
- Running: Instructions are being executed by the CPU.
- Waiting (Blocked): The process is waiting for an I/O event or signal.
- Terminated: The process has finished execution.

2. Process Control Block (PCB)
The operating system represents each process with a Process Control Block (PCB) containing Process ID (PID), Process State, Program Counter, CPU Registers, CPU Scheduling Information (priority, queue pointers), Memory Management Information, and Accounting / I/O Status.

3. CPU Scheduling Algorithms
The CPU scheduler selects from among the processes in the ready queue and allocates a CPU core to one of them.

Key Scheduling Criteria:
- CPU Utilization: Percentage of time the CPU is busy.
- Throughput: Number of processes completed per unit time.
- Turnaround Time: Total time elapsed from submission to completion.
- Waiting Time: Total amount of time spent waiting in the ready queue.
- Response Time: Time from request submission to first output response.

Algorithms:
a) First-Come, First-Served (FCFS): Non-preemptive. Simple FIFO queue. Suffers from the "Convoy Effect" where short processes wait behind a long CPU-bound process.
b) Shortest Job First (SJF): Selects process with smallest CPU burst time. Mathematically optimal for minimizing average waiting time, but difficult to predict future burst lengths.
c) Shortest Remaining Time First (SRTF): Preemptive version of SJF. If a new process arrives with a shorter remaining burst than the currently running process, CPU is preempted.
d) Round Robin (RR): Preemptive. Designed for time-sharing systems. Each process is allocated a fixed time slice called a time quantum (typically 10-100 ms). If quantum expires, the process is moved to the tail of the ready queue.
e) Priority Scheduling: Allocates CPU based on assigned priority. Can cause "Starvation" (indefinite blocking of low-priority processes). Solved by "Aging" (gradually increasing priority over time).

4. Critical Section Problem & Mutual Exclusion
When multiple concurrent processes access shared variables or data structures, race conditions can produce inconsistent state.
Three requirements for any valid critical section solution:
1. Mutual Exclusion: If process P is executing in its critical section, no other processes can be in their critical section.
2. Progress: If no process is in critical section and some wish to enter, only processes not in their remainder section can participate in deciding who enters next.
3. Bounded Waiting: A bound must exist on the number of times other processes are allowed to enter their critical sections after a process has made a request.`,
  },
];
