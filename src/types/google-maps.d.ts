/// <reference types="google.maps" />
export {};

declare global {
  interface Window {
    google?: typeof google;
    /** Called by the Maps JavaScript API once it has finished loading. */
    __mhMapsReady?: () => void;
  }
}
