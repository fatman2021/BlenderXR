import test from 'node:test';
import assert from 'node:assert/strict';
import { IspfEngine, PF_KEY_LEGEND } from './ispfEngine';

test('TSO Logon validates credentials and enters ISPF Primary Option Menu', () => {
  const ispf = new IspfEngine(false);
  assert.equal(ispf.loggedIn, false);

  const emptyUser = ispf.logon('', 'SYS1');
  assert.equal(emptyUser.ok, false);
  assert.equal(ispf.loggedIn, false);

  const emptyPass = ispf.logon('IBMUSER', '');
  assert.equal(emptyPass.ok, false);
  assert.equal(ispf.loggedIn, false);

  const ok = ispf.logon('kumar01', 'pass123');
  assert.equal(ok.ok, true);
  assert.equal(ispf.loggedIn, true);
  assert.equal(ispf.userId, 'KUMAR01');
  assert.equal(ispf.getActiveScreen()?.screenId, 'HOME');
});

test('ISPF command line navigation (3 Utilities, F3 Exit, M -> 15 DB2 V9.1) and PFSHOW ON/OFF', () => {
  const ispf = new IspfEngine(true);
  assert.equal(ispf.pfShow, false);

  ispf.executeCommand('PFSHOW ON');
  assert.equal(ispf.pfShow, true);
  assert.ok(PF_KEY_LEGEND.includes('F1=Help') && PF_KEY_LEGEND.includes('F9=Swap'));

  ispf.executeCommand('PFSHOW OFF');
  assert.equal(ispf.pfShow, false);

  // Type 3 -> Utilities, F3 -> back to Home
  ispf.executeCommand('3');
  assert.equal(ispf.getActiveScreen()?.screenId, 'UTILITIES');

  ispf.pressPFKey('F3');
  assert.equal(ispf.getActiveScreen()?.screenId, 'HOME');

  // M -> More -> 15 -> DB2 V9.1
  ispf.executeCommand('M');
  assert.equal(ispf.getActiveScreen()?.screenId, 'MORE');
  ispf.executeCommand('15');
  assert.equal(ispf.getActiveScreen()?.screenId, 'DB2_V91');

  ispf.pressPFKey('F3');
  assert.equal(ispf.getActiveScreen()?.screenId, 'MORE');
  ispf.pressPFKey('F3');
  assert.equal(ispf.getActiveScreen()?.screenId, 'HOME');
});

test('F1 Help, F7/F8 scrolling, F10 Actions, and F12 Cancel work cleanly', () => {
  const ispf = new IspfEngine(true);
  ispf.executeCommand('3');
  assert.equal(ispf.getActiveScreen()?.screenId, 'UTILITIES');

  // F1 opens Help, F3 returns to Utilities
  ispf.pressPFKey('F1');
  assert.equal(ispf.getActiveScreen()?.screenId, 'HELP');

  // F8 scrolls down, F7 scrolls back up
  const beforeScroll = ispf.renderScreen(ispf.activeScreenIndex)!;
  assert.equal(beforeScroll.scrollOffset, 0);
  ispf.pressPFKey('F8');
  const afterDown = ispf.renderScreen(ispf.activeScreenIndex)!;
  assert.ok(afterDown.scrollOffset > 0);
  ispf.pressPFKey('F7');
  const afterUp = ispf.renderScreen(ispf.activeScreenIndex)!;
  assert.equal(afterUp.scrollOffset, 0);

  // F3 returns from Help to Utilities
  ispf.pressPFKey('F3');
  assert.equal(ispf.getActiveScreen()?.screenId, 'UTILITIES');

  // F10 opens Actions bar, F12 cancels it
  ispf.pressPFKey('F10');
  assert.equal(ispf.actionBarOpen, true);
  ispf.pressPFKey('F12');
  assert.equal(ispf.actionBarOpen, false);
});

test('F2 Split Screen, START multiple screens, F9 Swap, and F3 closing screens', () => {
  const ispf = new IspfEngine(true);
  // Screen 1 -> Utilities (3)
  ispf.executeCommand('3');
  assert.equal(ispf.screens.length, 1);
  assert.equal(ispf.splitActive, false);

  // F2 splits screen and opens a new Home screen in second pane
  ispf.pressPFKey('F2');
  assert.equal(ispf.splitActive, true);
  assert.equal(ispf.screens.length, 2);
  assert.deepEqual(ispf.getVisibleScreenIndices(), [0, 1]);
  assert.equal(ispf.getActiveScreen()?.screenId, 'HOME');

  // F9 swaps between Screen 2 (HOME) and Screen 1 (UTILITIES)
  ispf.pressPFKey('F9');
  assert.equal(ispf.getActiveScreen()?.screenId, 'UTILITIES');
  ispf.pressPFKey('F9');
  assert.equal(ispf.getActiveScreen()?.screenId, 'HOME');

  // Navigate second screen to More (M) -> DB2 V9.1 (15)
  ispf.executeCommand('M');
  ispf.executeCommand('15');
  assert.equal(ispf.getActiveScreen()?.screenId, 'DB2_V91');

  // START spawns a 3rd logical screen at HOME; F9 still swaps panes/screens cleanly
  ispf.executeCommand('START');
  assert.equal(ispf.screens.length, 3);
  assert.equal(ispf.getActiveScreen()?.screenId, 'HOME');

  // Exit F3 closes Screen 3, then steps Screen 2 back DB2_V91 -> MORE -> HOME -> closes Screen 2
  ispf.pressPFKey('F3');
  assert.equal(ispf.screens.length, 2);
  assert.equal(ispf.getActiveScreen()?.screenId, 'DB2_V91');
  ispf.pressPFKey('F3');
  assert.equal(ispf.getActiveScreen()?.screenId, 'MORE');
  ispf.pressPFKey('F3');
  assert.equal(ispf.getActiveScreen()?.screenId, 'HOME');
  ispf.pressPFKey('F3');
  assert.equal(ispf.screens.length, 1);
  assert.equal(ispf.splitActive, false);
  assert.equal(ispf.getActiveScreen()?.screenId, 'UTILITIES');
});
