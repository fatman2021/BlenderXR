export type IspfScreenId =
  | 'HOME'
  | 'SETTINGS'
  | 'VIEW'
  | 'EDIT'
  | 'UTILITIES'
  | 'FOREGROUND'
  | 'BATCH'
  | 'COMMAND'
  | 'MORE'
  | 'DB2_V91'
  | 'SDSF'
  | 'HELP';

export interface IspfLogicalScreen {
  id: number;
  screenId: IspfScreenId;
  history: IspfScreenId[];
  scrollOffset: number;
  lastCommand: string;
}

export interface IspfRenderedScreen {
  logicalId: number;
  screenId: IspfScreenId;
  title: string;
  panelId: string;
  promptLabel: string;
  lines: string[];
  visibleLines: string[];
  totalLines: number;
  scrollOffset: number;
  rowRangeLabel: string;
  canScrollUp: boolean;
  canScrollDown: boolean;
}

export interface IspfActionBarItem {
  id: string;
  label: string;
  summary: string;
  targetScreen?: IspfScreenId;
}

export const ISPF_ACTION_BAR_ITEMS: IspfActionBarItem[] = [
  { id: 'menu', label: 'Menu', summary: 'Primary Option Menu, Settings (0), Exit (F3)', targetScreen: 'HOME' },
  { id: 'utilities', label: 'Utilities', summary: 'Library, Data Set, Move/Copy, DSLIST (Opt 3)', targetScreen: 'UTILITIES' },
  { id: 'compilers', label: 'Compilers', summary: 'Foreground & Batch JCL Compilers (Opt 4/5)', targetScreen: 'FOREGROUND' },
  { id: 'options', label: 'Options', summary: 'ISPF Settings, PFSHOW ON/OFF, Terminal Params', targetScreen: 'SETTINGS' },
  { id: 'status', label: 'Status', summary: 'TSO Multi-User Time Sharing & SDSF Spool', targetScreen: 'SDSF' },
  { id: 'help', label: 'Help', summary: 'ISPF Keyboard & PF1-PF12 Navigation Help', targetScreen: 'HELP' },
];

export const PF_KEY_LEGEND =
  'F1=Help   F2=Split   F3=Exit   F7=Up   F8=Down   F9=Swap   F10=Actions   F12=Cancel';

interface ScreenDefinition {
  panelId: string;
  title: string;
  promptLabel: string;
  lines: string[];
}

const SCREEN_DEFS: Record<IspfScreenId, ScreenDefinition> = {
  HOME: {
    panelId: 'ISR@PRIM',
    title: 'ISPF PRIMARY OPTION MENU',
    promptLabel: 'Option ===>',
    lines: [
      '0  Settings      Terminal and user parameters         Userid . : IBMUSER',
      '1  View          Display source data or listings      Time . . : ACTIVE',
      '2  Edit          Create or change source data         Terminal : 3278',
      '3  Utilities     Perform utility functions            Screen . : ISPF/TSO',
      '4  Foreground    Interactive language processing      Language : ENGLISH',
      '5  Batch         Submit job for language processing   Appl ID  : ISR',
      '6  Command       Enter TSO or Workstation commands    PFSHOW . : KEY BAR',
      '7  Dialog Test   Perform dialog testing               Scroll . : PAGE',
      '9  IBM Products  IBM program development products',
      '11 Workplace     ISPF Object/Action Workplace',
      'M  More          Additional IBM & DB2 V9.1 Options',
      '15 DB2 V9.1      DB2 Interactive (SPUFI / DCLGEN / Utils)',
      'X  Exit          Terminate ISPF using log and list defaults',
      '',
      '--- MAINFRAME SOFTWARE ENVIRONMENTS & KEYBOARD NAVIGATION ---',
      '• TSO (Time Sharing Option): Multi-user concurrent OS time-sharing.',
      '• ISPF (Interactive System Productivity Facility): Full-screen menus.',
      '• Banking, Insurance & Retail rely on z/OS security & bulk speed.',
      '• Keyboard Nav: Type option (e.g. 3, M, 15) + Enter; PFSHOW ON / OFF;',
      '  START (new screen); F1 Help, F2 Split, F3 Exit, F7/F8 Scroll, F9 Swap.',
    ],
  },
  UTILITIES: {
    panelId: 'ISRUTIL',
    title: 'UTILITY SELECTION PANEL',
    promptLabel: 'Option ===>',
    lines: [
      '1  Library       Compress or print data set. Print index listing.',
      '                 Print, rename, delete, or browse members',
      '2  Data Set      Allocate, rename, delete, catalog, uncatalog, or',
      '                 display information of an entire data set',
      '3  Move/Copy     Move, copy, or promote members or data sets',
      '4  Dslist        Print or display (to process) list of data set names',
      '                 Print or display VTOC information',
      '5  Reset         Reset statistics for members of ISPF library',
      '6  Hardcopy      Initiate hardcopy output',
      '8  Outlist       Display, delete, or print held job output (JES2)',
      '9  Commands      Create/change an application command table',
      '11 Format        Format definition for formatted data',
      '12 SuperC        Compare data sets (Standard Compare)',
      '13 SuperCE       Compare data sets Extended',
      '14 Search-For    Search data sets for strings of data',
      '15 Search-ForE   Search data sets Extended (RegEx / Batch)',
      '16 Compare       Compare workstation & mainframe PDS libraries',
      '17 VTOC          Volume Table of Contents disk allocation map',
    ],
  },
  MORE: {
    panelId: 'ISR@MORE',
    title: 'ADDITIONAL IBM & ENTERPRISE OPTIONS (MORE)',
    promptLabel: 'Option ===>',
    lines: [
      '12 SDSF          System Display and Search Facility (JES2 Spool)',
      '13 QMF           Query Management Facility (Enterprise Reports)',
      '14 CICS          Online Real-Time Transaction Monitor (Banking/POS)',
      '15 DB2 V9.1      DB2 Version 9.1 Interactive Menu (SPUFI / DCLGEN)',
      '16 File-AID      VSAM / Sequential / DB2 Record Editor',
      '17 IMS           Hierarchical Database & Transaction Utility',
      '18 RACF          Resource Access Control Facility (Zero-Virus Sec)',
      '19 TapeMgr       DASD & Multi-Frame Exabyte Tape Inventory',
      '20 NetView       SNA / TCP/IP TN3270 Mainframe Link Monitor',
      '21 ChangeMan     Source Version Promotion & Production Audit',
      '22 Abend-AID     Batch JCL Failure & Dump Analyzer',
      '23 Endevor       Enterprise Software Change Lifecycle',
      '',
      'Tip: Enter 15 for DB2 V9.1, or type START to open another screen.',
    ],
  },
  DB2_V91: {
    panelId: 'DSNEPRI',
    title: 'DB2I PRIMARY OPTION MENU (DB2 V9.1)',
    promptLabel: 'Select one ===>',
    lines: [
      '1  SPUFI         (Process SQL statements interactively)',
      '2  DCLGEN        (Generate SQL and source language declarations)',
      '3  PROGRAM PREP  (Prepare a DB2 application program to run)',
      '4  PRECOMPILE    (Invoke DB2 precompiler)',
      '5  BIND/REBIND/FREE (BIND, REBIND, or FREE plans or packages)',
      '6  RUN           (RUN an SQL program under TSO)',
      '7  DB2 COMMANDS  (Issue DB2 operator commands)',
      '8  UTILITIES     (Invoke DB2 online utilities: LOAD/UNLOAD/REORG)',
      'D  DB2I DEFAULTS (Set global parameters for DB2 V9.1)',
      'X  EXIT          (Leave DB2I / Press F3 to exit)',
      '',
      'Subsystem: DSN9 (DB2 V9.1 Enterprise Server)',
      'Active Workloads: Banking Core Ledger · Insurance Claims · Retail POS',
      'Tip: Press F9 to Swap back to Utilities or other open screens.',
    ],
  },
  SETTINGS: {
    panelId: 'ISPOPT0',
    title: 'ISPF SETTINGS & TERMINAL PARAMETERS',
    promptLabel: 'Command ===>',
    lines: [
      'Terminal Type . . . : 3278 Model 2 (24 x 80 Color Phosphor)',
      'Screen Format . . . : STD (Supports F2 Split Screen & F9 Swap)',
      'Command Line Place  : TOP (Option ===> / Command ===>)',
      'Function Key Legend : Controlled via PFSHOW ON / PFSHOW OFF',
      'Tab / Cursor Mode . : Keyboard Driven Navigation (No Mouse Required)',
      '',
      'Scroll Default  . . : PAGE (F7 = Scroll Up, F8 = Scroll Down)',
      'Log / List Defaults : Auto-Keep Spool Output in SYSOUT Class X',
      'Session Timeout . . : Disabled for Active TSO User',
      'Security Context  . : RACF Verified / Zero-Virus Hardware Isolated',
      '',
      'Tip: Type PFSHOW ON or PFSHOW OFF at any Command/Option prompt.',
    ],
  },
  VIEW: {
    panelId: 'ISRBRO01',
    title: 'VIEW DATA SET: AD.TEST.JCL(JOBCARD)',
    promptLabel: 'Command ===>',
    lines: [
      '----+----1----+----2----+----3----+----4----+----5----+----6----+----7--',
      '//ADJOB01  JOB (AD01),\'PS FILE\',CLASS=A,MSGCLASS=X,',
      '//             MSGLEVEL=(1,1),NOTIFY=&SYSUID,PRTY=10',
      '//* ------------------------------------------------------------------',
      '//* COL 1-2  : // Identifier (Null / Start of JCL Card)',
      '//* COL 3-10 : Job Name (8 Bytes Max)',
      '//* COL 12+  : Job Operands & Keyword Parameters',
      '//* ------------------------------------------------------------------',
      '//STEP01   EXEC PGM=IEFBR14',
      '//SYSPRINT DD SYSOUT=*',
      '//DDIN     DD DSN=BANKING.CORE.LEDGER,DISP=SHR',
      '//DDOUT    DD DSN=BANKING.DAILY.SETTLEMENT,DISP=(NEW,CATLG,DELETE),',
      '//            UNIT=SYSDA,SPACE=(CYL,(10,5),RLSE)',
      '/* EOF',
    ],
  },
  EDIT: {
    panelId: 'ISREDDE2',
    title: 'EDIT PDS MEMBER: AD.TEST.JCL(JOBCARD)',
    promptLabel: 'Command ===>',
    lines: [
      'Columns 00001 00072',
      '****** ***************************** Top of Data ******************************',
      '000100 //ADJOB01  JOB (AD01),\'PS FILE\',CLASS=A,MSGCLASS=X,',
      '000200 //             MSGLEVEL=(1,1),NOTIFY=&SYSUID,PRTY=10',
      '000300 //STEP01   EXEC PGM=IKJEFT01',
      '000400 //SYSTSPRT DD SYSOUT=*',
      '000500 //SYSTSIN  DD *',
      '000600   DSN SYSTEM(DSN9)',
      '000700   RUN PROGRAM(LEDGER01) PLAN(BANKPLAN)',
      '000800   END',
      '000900 /*',
      '****** **************************** Bottom of Data ****************************',
      '',
      'Tip: Switch to BASIC/JCL mode anytime to edit & SUBmit live Job Cards.',
    ],
  },
  FOREGROUND: {
    panelId: 'ISRFPR',
    title: 'FOREGROUND SELECTION PANEL (COMPILERS)',
    promptLabel: 'Option ===>',
    lines: [
      '1  High Level Assembler (HLASM)',
      '2  OS/VS COBOL / Enterprise COBOL for z/OS',
      '3  PL/I Optimizing Compiler',
      '4  VS FORTRAN',
      '5  PASCAL / C/C++ for z/OS',
      '7  Linkage Editor / Binder',
      '9  SCRIPT/VS Document Composition',
      '10 ISPF Dialog Tag Language (DTL)',
      '',
      'Press F3 to return to Primary Option Menu.',
    ],
  },
  BATCH: {
    panelId: 'ISRBCH',
    title: 'BATCH SELECTION PANEL (JES2 JCL SUBMISSION)',
    promptLabel: 'Option ===>',
    lines: [
      '1  High Level Assembler Batch JCL',
      '2  Enterprise COBOL Batch Compile & Link',
      '3  PL/I Batch Compile',
      '7  Program Binder Batch Job',
      'S  Submit Active JCL Job Card from AD.TEST.JCL(JOBCARD)',
      '',
      'Note: Batch processing executes scheduled bulk workloads overnight',
      'or on demand across multi-frame IBM z/OS processors.',
      'Press F3 to return to previous panel.',
    ],
  },
  COMMAND: {
    panelId: 'ISRTSO',
    title: 'TSO COMMAND PROCESSOR (TIME SHARING OPTION)',
    promptLabel: 'Enter TSO or CLIST command ===>',
    lines: [
      'TSO (Time Sharing Option) allows multiple users to work on the',
      'mainframe operating system concurrently via 3270 terminals.',
      '',
      'Supported Interactive Commands here:',
      '  TIME      Display current mainframe CPU & session clock',
      '  LISTCAT   List cataloged user PDS & VSAM datasets',
      '  STATUS    Show JES2 batch jobs queued for current User ID',
      '  PFSHOW ON / PFSHOW OFF   Toggle bottom PF1-PF12 key display',
      '  START     Spawn a new ISPF logical screen (Home Screen)',
      '  SPLIT     Split terminal into two ISPF screens (or press F2)',
      '  SWAP      Switch between logical screens (or press F9)',
    ],
  },
  SDSF: {
    panelId: 'ISF@MAIN',
    title: 'SDSF PRIMARY OPTION MENU (JES2 SPOOL)',
    promptLabel: 'Command ===>',
    lines: [
      'DA   Active users & jobs running on z/OS LPAR',
      'I    Input queue (waiting batch JCL jobs)',
      'O    Output queue (completed SYSOUT reports)',
      'H    Held output queue (MSGCLASS=X)',
      'ST   Status of jobs (ADJOB01, BANKDAY1, INSCLM02, RETPOSS3)',
      'LOG  System console log (SYSLOG)',
      '',
      'JOBNAME   JOBID     OWNER    PRTY  QUEUE      RC',
      'ADJOB01   JOB00412  IBMUSER   10   PRINT      MAXCC=0000',
      'BANKDAY1  JOB00415  SYSADM    12   EXECUTION  ACTIVE',
      'INSCLM02  JOB00419  INSUSER   10   OUTPUT     MAXCC=0000',
      'RETPOSS3  JOB00422  RETAIL    09   OUTPUT     MAXCC=0004',
    ],
  },
  HELP: {
    panelId: 'ISPHELP',
    title: 'ISPF TUTORIAL & KEYBOARD NAVIGATION HELP',
    promptLabel: 'Option ===>',
    lines: [
      'MAINFRAME KEYBOARD NAVIGATION REFERENCE (NO MOUSE REQUIRED)',
      '--------------------------------------------------------------------',
      'F1  (PF1)  : HELP      Display contextual ISPF Help (this screen).',
      'F2  (PF2)  : SPLIT     Split screen into two independent ISPF views',
      '                       and open a second Home Screen.',
      'F3  (PF3)  : EXIT      Return to previous menu / close split screen.',
      'F7  (PF7)  : UP        Scroll content window Up (mouse wheel equiv).',
      'F8  (PF8)  : DOWN      Scroll content window Down (mouse wheel equiv).',
      'F9  (PF9)  : SWAP      Swap focus between split or START screens.',
      'F10 (PF10) : ACTIONS   Open/focus top ISPF Action Bar menus.',
      'F12 (PF12) : CANCEL    Cancel current entry, menu, or Action Bar.',
      '',
      'ISPF COMMAND LINE SHORTCUTS (Option ===> / Command ===>):',
      '  3            Open Utilities (from Primary Option Menu)',
      '  M -> 15      Open More Options -> DB2 V9.1 Interactive Menu',
      '  =3 / =15     Direct jump from any screen to Utilities / DB2',
      '  PFSHOW ON    Display F1-F12 function keys at bottom of screen',
      '  PFSHOW OFF   Hide function keys from bottom of screen',
      '  START        Open another logical Home Screen (use F9 to swap)',
      '  LOGOFF       Sign off TSO/ISPF back to Terminal Logon screen',
      '',
      'Press F3 to exit Help and return to your previous screen.',
    ],
  },
};

export const PAGE_VISIBLE_LINES = 10;

export class IspfEngine {
  public loggedIn: boolean = false;
  public userId: string = 'IBMUSER';
  public procedure: string = 'ISPFPROC';
  public pfShow: boolean = false; // Video demo turns it on via PFSHOW ON!
  public splitActive: boolean = false;
  public activePaneIndex: 0 | 1 = 0;
  public paneScreenIndices: [number, number] = [0, 0];
  public screens: IspfLogicalScreen[] = [];
  public activeScreenIndex: number = 0;
  public actionBarOpen: boolean = false;
  public activeActionMenuId: string | null = null;
  public statusMessage: string = 'ENTER USERID AND PASSWORD TO LOGON TO TSO/ISPF.';
  private nextScreenIdCounter: number = 1;
  private logonTimeMs: number = 0;
  public dynamicJobs: Array<{ jobName: string; jobId: string; owner: string; prty: number; queue: string; rc: string }> = [];

  public recordJesJob(job: { jobName: string; jobId: string; owner: string; prty: number; queue: string; rc: string }): void {
    this.dynamicJobs.unshift(job);
    if (this.dynamicJobs.length > 20) this.dynamicJobs.pop();
  }

  constructor(autoLogon: boolean = false) {
    if (autoLogon) {
      this.logon('IBMUSER', 'SYS1');
    }
  }

  public logon(userIdInput: string, passwordInput: string): { ok: boolean; message: string } {
    const uid = userIdInput.trim().toUpperCase();
    const pwd = passwordInput.trim();
    if (!uid) {
      this.statusMessage = 'IKJ56420I USERID MISSING — ENTER VALID TSO USERID.';
      return { ok: false, message: this.statusMessage };
    }
    if (!pwd) {
      this.statusMessage = 'IKJ56421I PASSWORD MISSING — ENTER PASSWORD FOR ' + uid + '.';
      return { ok: false, message: this.statusMessage };
    }
    this.userId = uid.slice(0, 8);
    this.loggedIn = true;
    this.splitActive = false;
    this.activePaneIndex = 0;
    this.nextScreenIdCounter = 1;
    this.screens = [
      {
        id: this.nextScreenIdCounter++,
        screenId: 'HOME',
        history: [],
        scrollOffset: 0,
        lastCommand: '',
      },
    ];
    this.activeScreenIndex = 0;
    this.paneScreenIndices = [0, 0];
    this.actionBarOpen = false;
    this.activeActionMenuId = null;
    this.logonTimeMs = Date.now();
    this.statusMessage = `TSO/E LOGON ACCEPTED FOR ${this.userId} — WELCOME TO ISPF PRIMARY OPTION MENU.`;
    return { ok: true, message: this.statusMessage };
  }

  public logoff(): string {
    this.loggedIn = false;
    this.splitActive = false;
    this.screens = [];
    this.activeScreenIndex = 0;
    this.actionBarOpen = false;
    this.activeActionMenuId = null;
    this.statusMessage = `IKJ56470I ${this.userId} LOGGED OFF TSO/ISPF.`;
    return this.statusMessage;
  }

  public getActiveScreen(): IspfLogicalScreen | null {
    if (!this.loggedIn || this.screens.length === 0) return null;
    return this.screens[this.activeScreenIndex] || this.screens[0];
  }

  public getVisibleScreenIndices(): number[] {
    if (!this.loggedIn || this.screens.length === 0) return [];
    if (!this.splitActive) return [this.activeScreenIndex];
    const topIdx = Math.min(this.paneScreenIndices[0], this.screens.length - 1);
    const botIdx = Math.min(this.paneScreenIndices[1], this.screens.length - 1);
    return [topIdx, botIdx];
  }

  public focusPane(paneIndex: 0 | 1): string {
    if (!this.splitActive) return this.statusMessage;
    this.activePaneIndex = paneIndex;
    this.activeScreenIndex = Math.min(this.paneScreenIndices[paneIndex], this.screens.length - 1);
    const scr = this.getActiveScreen();
    this.statusMessage = scr
      ? `FOCUS ON SCREEN ${scr.id} (${SCREEN_DEFS[scr.screenId].title})`
      : 'FOCUS UPDATED';
    return this.statusMessage;
  }

  public executeCommand(rawCmd: string): string {
    if (!this.loggedIn) {
      return 'NOT LOGGED ON — ENTER USERID AND PASSWORD FIRST.';
    }
    const trimmed = rawCmd.trim();
    const upper = trimmed.toUpperCase();
    const scr = this.getActiveScreen();
    if (!scr) return '';

    if (!upper) {
      this.statusMessage = 'READY.';
      return this.statusMessage;
    }

    scr.lastCommand = upper;
    this.actionBarOpen = false;
    this.activeActionMenuId = null;

    // PFSHOW ON / OFF
    if (upper === 'PFSHOW ON' || upper === 'PFSHOW') {
      this.pfShow = true;
      this.statusMessage = 'PFSHOW ON — FUNCTION KEYS F1-F12 DISPLAYED AT BOTTOM OF SCREEN.';
      return this.statusMessage;
    }
    if (upper === 'PFSHOW OFF') {
      this.pfShow = false;
      this.statusMessage = 'PFSHOW OFF — FUNCTION KEY DISPLAY HIDDEN.';
      return this.statusMessage;
    }

    // LOGOFF / EXIT / X
    if (upper === 'LOGOFF') {
      return this.logoff();
    }

    // START [option] -> opens an additional logical screen
    if (upper === 'START' || upper.startsWith('START ')) {
      const arg = upper.slice(5).trim();
      const targetScreen = this.resolveOptionTarget('HOME', arg) || 'HOME';
      return this.openNewLogicalScreen(targetScreen);
    }

    // SPLIT -> F2
    if (upper === 'SPLIT') {
      return this.pressPFKey('F2');
    }

    // SWAP -> F9
    if (upper === 'SWAP') {
      return this.pressPFKey('F9');
    }

    // UP / DOWN aliases
    if (upper === 'UP') return this.pressPFKey('F7');
    if (upper === 'DOWN') return this.pressPFKey('F8');
    if (upper === 'HELP') return this.pressPFKey('F1');
    if (upper === 'END' || upper === 'EXIT' || upper === 'X') return this.pressPFKey('F3');
    if (upper === 'CANCEL') return this.pressPFKey('F12');

    // Direct jump syntax =3, =M, =15, =0
    if (upper.startsWith('=')) {
      const jumpTarget = this.resolveOptionTarget('HOME', upper.slice(1).trim());
      if (jumpTarget) {
        this.navigateScreen(scr, jumpTarget);
        return this.statusMessage;
      }
      this.statusMessage = `ISPP100 PANEL '${upper}' NOT FOUND.`;
      return this.statusMessage;
    }

    // TSO commands when inside COMMAND screen (Option 6) or prefixed with TSO
    if (scr.screenId === 'COMMAND' || upper.startsWith('TSO ')) {
      const tsoCmd = upper.startsWith('TSO ') ? upper.slice(4).trim() : upper;
      if (tsoCmd === 'TIME') {
        const now = new Date();
        const elapsedSec = this.logonTimeMs > 0 ? Math.max(0, Math.floor((now.getTime() - this.logonTimeMs) / 1000)) : 0;
        const hh = String(Math.floor(elapsedSec / 3600)).padStart(2, '0');
        const mm = String(Math.floor((elapsedSec % 3600) / 60)).padStart(2, '0');
        const ss = String(elapsedSec % 60).padStart(2, '0');
        const clock = now.toLocaleTimeString('en-US', { hour12: true });
        this.statusMessage = `IKJ56650I TIME-${clock}. SESSION-${hh}:${mm}:${ss} (${this.userId}) [VIRTUAL TSO]`;
        return this.statusMessage;
      }
      if (tsoCmd === 'LISTCAT' || tsoCmd === 'LISTDS') {
        this.statusMessage = `IDC3012I VIRTUAL CATALOG FOR ${this.userId}: ${this.userId}.TEST.JCL (DSORG=PO), ${this.userId}.COBOL.SRC`;
        return this.statusMessage;
      }
      if (tsoCmd === 'STATUS') {
        if (this.dynamicJobs.length > 0) {
          const j = this.dynamicJobs[0];
          this.statusMessage = `IKJ56192I JOB ${j.jobName}(${j.jobId}) ${j.queue} ${j.rc} FOR ${j.owner}`;
        } else {
          this.statusMessage = `IKJ56192I NO SUBMITTED JOBS IN VIRTUAL JES2 QUEUE FOR ${this.userId}.`;
        }
        return this.statusMessage;
      }
    }

    // Option selection on current screen
    const nextScreen = this.resolveOptionTarget(scr.screenId, upper);
    if (nextScreen) {
      this.navigateScreen(scr, nextScreen);
      return this.statusMessage;
    }

    this.statusMessage = `INVALID OPTION OR COMMAND '${upper}' ON ${SCREEN_DEFS[scr.screenId].panelId}. PRESS F1 FOR HELP.`;
    return this.statusMessage;
  }

  public pressPFKey(key: string): string {
    const k = key.trim().toUpperCase();
    if (!this.loggedIn) {
      this.statusMessage = 'LOGON TO TSO/ISPF BEFORE USING FUNCTION KEYS.';
      return this.statusMessage;
    }
    const scr = this.getActiveScreen();
    if (!scr) return '';

    if (k === 'F1' || k === 'PF1') {
      this.actionBarOpen = false;
      if (scr.screenId !== 'HELP') {
        this.navigateScreen(scr, 'HELP');
        this.statusMessage = 'F1 HELP DISPLAYED — PRESS F3 TO RETURN TO PREVIOUS SCREEN.';
      } else {
        this.statusMessage = 'ALREADY ON HELP SCREEN — PRESS F3 TO EXIT HELP.';
      }
      return this.statusMessage;
    }

    if (k === 'F2' || k === 'PF2') {
      this.actionBarOpen = false;
      if (!this.splitActive) {
        this.splitActive = true;
        const firstIdx = this.activeScreenIndex;
        // Open one more Home Screen if user only had 1 screen open
        let secondIdx: number;
        if (this.screens.length === 1) {
          this.screens.push({
            id: this.nextScreenIdCounter++,
            screenId: 'HOME',
            history: [],
            scrollOffset: 0,
            lastCommand: '',
          });
          secondIdx = this.screens.length - 1;
        } else {
          secondIdx = (firstIdx + 1) % this.screens.length;
        }
        this.paneScreenIndices = [firstIdx, secondIdx];
        this.activePaneIndex = 1;
        this.activeScreenIndex = secondIdx;
        this.statusMessage = `F2 SPLIT SCREEN ACTIVE — SCREEN ${this.screens[firstIdx].id} & NEW HOME SCREEN ${this.screens[secondIdx].id} (PRESS F9 TO SWAP).`;
      } else {
        // Already split: open another logical screen in the active pane or focus other pane
        const nextPane: 0 | 1 = this.activePaneIndex === 0 ? 1 : 0;
        this.activePaneIndex = nextPane;
        this.activeScreenIndex = this.paneScreenIndices[nextPane];
        this.statusMessage = `SPLIT SCREEN ALREADY ACTIVE — FOCUSED SCREEN ${this.screens[this.activeScreenIndex].id}. PRESS F3 TO CLOSE SPLIT.`;
      }
      return this.statusMessage;
    }

    if (k === 'F3' || k === 'PF3') {
      if (this.actionBarOpen) {
        this.actionBarOpen = false;
        this.activeActionMenuId = null;
        this.statusMessage = 'ACTION BAR CLOSED.';
        return this.statusMessage;
      }
      if (scr.history.length > 0) {
        const prev = scr.history.pop()!;
        scr.screenId = prev;
        scr.scrollOffset = 0;
        this.statusMessage = `F3 EXIT — RETURNED TO ${SCREEN_DEFS[prev].title}.`;
        return this.statusMessage;
      }
      if (this.screens.length > 1) {
        const closedId = scr.id;
        const closedIdx = this.activeScreenIndex;
        this.screens.splice(closedIdx, 1);
        // Clamp pane indices cleanly
        this.paneScreenIndices[0] = Math.min(this.paneScreenIndices[0], this.screens.length - 1);
        this.paneScreenIndices[1] = Math.min(this.paneScreenIndices[1], this.screens.length - 1);
        if (this.screens.length <= 1) {
          this.splitActive = false;
          this.activePaneIndex = 0;
          this.activeScreenIndex = 0;
          this.paneScreenIndices = [0, 0];
        } else {
          if (this.paneScreenIndices[0] === this.paneScreenIndices[1]) {
            this.paneScreenIndices[1] = (this.paneScreenIndices[0] + 1) % this.screens.length;
          }
          this.activeScreenIndex = this.paneScreenIndices[this.activePaneIndex];
        }
        this.statusMessage = `F3 CLOSED LOGICAL SCREEN ${closedId} — ACTIVE SCREEN ${this.screens[this.activeScreenIndex].id}.`;
        return this.statusMessage;
      }
      this.statusMessage = 'AT PRIMARY OPTION MENU (PRESS F1 FOR HELP OR TYPE LOGOFF).';
      return this.statusMessage;
    }

    if (k === 'F7' || k === 'PF7') {
      const def = SCREEN_DEFS[scr.screenId];
      if (scr.scrollOffset <= 0) {
        this.statusMessage = `F7 UP: TOP OF ${def.panelId} DATA REACHED.`;
      } else {
        scr.scrollOffset = Math.max(0, scr.scrollOffset - Math.max(4, PAGE_VISIBLE_LINES - 2));
        this.statusMessage = `F7 SCROLLED UP (ROW ${scr.scrollOffset + 1} OF ${def.lines.length}).`;
      }
      return this.statusMessage;
    }

    if (k === 'F8' || k === 'PF8') {
      const def = SCREEN_DEFS[scr.screenId];
      const maxOffset = Math.max(0, def.lines.length - PAGE_VISIBLE_LINES);
      if (scr.scrollOffset >= maxOffset) {
        this.statusMessage = `F8 DOWN: BOTTOM OF ${def.panelId} DATA REACHED.`;
      } else {
        scr.scrollOffset = Math.min(maxOffset, scr.scrollOffset + Math.max(4, PAGE_VISIBLE_LINES - 2));
        this.statusMessage = `F8 SCROLLED DOWN (ROW ${scr.scrollOffset + 1} OF ${def.lines.length}).`;
      }
      return this.statusMessage;
    }

    if (k === 'F9' || k === 'PF9') {
      this.actionBarOpen = false;
      if (this.splitActive) {
        this.activePaneIndex = this.activePaneIndex === 0 ? 1 : 0;
        this.activeScreenIndex = Math.min(this.paneScreenIndices[this.activePaneIndex], this.screens.length - 1);
        const target = this.getActiveScreen()!;
        this.statusMessage = `F9 SWAP -> SCREEN ${target.id} (${SCREEN_DEFS[target.screenId].title}).`;
        return this.statusMessage;
      }
      if (this.screens.length > 1) {
        this.activeScreenIndex = (this.activeScreenIndex + 1) % this.screens.length;
        const target = this.getActiveScreen()!;
        this.statusMessage = `F9 SWAP -> SCREEN ${target.id} OF ${this.screens.length} (${SCREEN_DEFS[target.screenId].title}).`;
        return this.statusMessage;
      }
      this.statusMessage = 'F9 SWAP: ONLY ONE SCREEN ACTIVE. PRESS F2 (SPLIT) OR TYPE START.';
      return this.statusMessage;
    }

    if (k === 'F10' || k === 'PF10') {
      this.actionBarOpen = !this.actionBarOpen;
      this.activeActionMenuId = this.actionBarOpen ? ISPF_ACTION_BAR_ITEMS[0].id : null;
      this.statusMessage = this.actionBarOpen
        ? 'F10 ACTIONS MENU OPEN — SELECT ITEM OR PRESS F12 TO CANCEL.'
        : 'ACTIONS MENU CLOSED.';
      return this.statusMessage;
    }

    if (k === 'F12' || k === 'PF12') {
      if (this.actionBarOpen) {
        this.actionBarOpen = false;
        this.activeActionMenuId = null;
        this.statusMessage = 'F12 CANCEL — ACTION BAR DISMISSED.';
        return this.statusMessage;
      }
      if (scr.history.length > 0) {
        const prev = scr.history.pop()!;
        scr.screenId = prev;
        scr.scrollOffset = 0;
        this.statusMessage = `F12 CANCELLED INPUT — RETURNED TO ${SCREEN_DEFS[prev].title}.`;
        return this.statusMessage;
      }
      scr.lastCommand = '';
      this.statusMessage = 'F12 CANCEL — COMMAND LINE CLEARED.';
      return this.statusMessage;
    }

    this.statusMessage = `FUNCTION KEY ${k} NOT ASSIGNED ON THIS PANEL.`;
    return this.statusMessage;
  }

  public triggerActionBarItem(itemId: string): string {
    const item = ISPF_ACTION_BAR_ITEMS.find((i) => i.id === itemId);
    if (!item) return this.statusMessage;
    this.activeActionMenuId = item.id;
    this.actionBarOpen = false;
    const scr = this.getActiveScreen();
    if (scr && item.targetScreen && scr.screenId !== item.targetScreen) {
      this.navigateScreen(scr, item.targetScreen);
      this.statusMessage = `ACTION [${item.label.toUpperCase()}]: ${item.summary}`;
    } else {
      this.statusMessage = `ACTION [${item.label.toUpperCase()}]: ${item.summary}`;
    }
    return this.statusMessage;
  }

  private openNewLogicalScreen(targetScreen: IspfScreenId): string {
    const newScr: IspfLogicalScreen = {
      id: this.nextScreenIdCounter++,
      screenId: targetScreen,
      history: [],
      scrollOffset: 0,
      lastCommand: '',
    };
    this.screens.push(newScr);
    const newIndex = this.screens.length - 1;
    this.activeScreenIndex = newIndex;
    if (this.splitActive) {
      this.paneScreenIndices[this.activePaneIndex] = newIndex;
    }
    this.statusMessage = `START: OPENED SCREEN ${newScr.id} (${SCREEN_DEFS[targetScreen].title}). USE F9 TO SWAP.`;
    return this.statusMessage;
  }

  private navigateScreen(scr: IspfLogicalScreen, target: IspfScreenId) {
    if (scr.screenId !== target) {
      scr.history.push(scr.screenId);
      scr.screenId = target;
    }
    scr.scrollOffset = 0;
    this.statusMessage = `OPENED ${SCREEN_DEFS[target].panelId} — ${SCREEN_DEFS[target].title}.`;
  }

  private resolveOptionTarget(current: IspfScreenId, input: string): IspfScreenId | null {
    if (current === 'HOME') {
      if (input === '0') return 'SETTINGS';
      if (input === '1') return 'VIEW';
      if (input === '2') return 'EDIT';
      if (input === '3') return 'UTILITIES';
      if (input === '4') return 'FOREGROUND';
      if (input === '5') return 'BATCH';
      if (input === '6') return 'COMMAND';
      if (input === 'M') return 'MORE';
      if (input === '15' || input === 'DB2' || input === 'M.15') return 'DB2_V91';
      if (input === '12' || input === 'SDSF') return 'SDSF';
      if (input === '3.8') return 'SDSF';
    }
    if (current === 'MORE') {
      if (input === '12' || input === 'SDSF') return 'SDSF';
      if (input === '15' || input === 'DB2') return 'DB2_V91';
    }
    if (current === 'UTILITIES') {
      if (input === '8') return 'SDSF';
    }
    return null;
  }

  public renderScreen(screenIndex: number): IspfRenderedScreen | null {
    const scr = this.screens[screenIndex];
    if (!scr) return null;
    const def = SCREEN_DEFS[scr.screenId];
    let lines = def.lines;
    if (scr.screenId === 'SDSF') {
      const header = def.lines.slice(0, 8);
      const liveRows = this.dynamicJobs.map(
        (j) =>
          `${j.jobName.padEnd(9)} ${j.jobId.padEnd(9)} ${j.owner.padEnd(8)} ${String(j.prty).padStart(2, '0')}   ${j.queue.padEnd(10)} ${j.rc}`
      );
      lines =
        liveRows.length > 0
          ? [...header, ...liveRows]
          : [...header, '(No JES2 jobs submitted yet in this session. Run SUB in BASIC/JCL mode.)'];
    }
    const total = lines.length;
    const maxOffset = Math.max(0, total - PAGE_VISIBLE_LINES);
    const offset = Math.min(scr.scrollOffset, maxOffset);
    const visibleLines = lines.slice(offset, offset + PAGE_VISIBLE_LINES);
    const endRow = Math.min(total, offset + visibleLines.length);
    return {
      logicalId: scr.id,
      screenId: scr.screenId,
      title: def.title,
      panelId: def.panelId,
      promptLabel: def.promptLabel,
      lines,
      visibleLines,
      totalLines: total,
      scrollOffset: offset,
      rowRangeLabel: `ROW ${offset + 1}-${endRow} OF ${total}`,
      canScrollUp: offset > 0,
      canScrollDown: offset < maxOffset,
    };
  }
}
