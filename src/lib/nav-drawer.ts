/** Lets the welcome cards open the phone menu, which the Sidebar owns. */
export const NAV_DRAWER_EVENT = "les:nav-drawer";

export function setNavDrawer(open: boolean) {
  window.dispatchEvent(new CustomEvent<boolean>(NAV_DRAWER_EVENT, { detail: open }));
}
