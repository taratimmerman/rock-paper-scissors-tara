type MockChangeListener =
  | ((this: MediaQueryList, event: MediaQueryListEvent) => unknown)
  | EventListenerObject;

export interface MockMediaQueryList extends MediaQueryList {
  setMatches(matches: boolean): void;
  fireChange(): void;
  listenerCount(): number;
  listenerOperations: string[];
}

export function createMockMediaQueryList(
  initialMatches = false,
): MockMediaQueryList {
  let matches = initialMatches;
  const listeners = new Set<MockChangeListener>();
  const listenerOperations: string[] = [];

  const mediaQueryList: MockMediaQueryList = {
    get matches() {
      return matches;
    },
    media: "(prefers-color-scheme: dark)",
    onchange: null,
    addEventListener: (
      _type: "change",
      listener: MockChangeListener | null,
    ) => {
      if (!listener) return;
      listeners.add(listener);
      listenerOperations.push("add");
    },
    removeEventListener: (
      _type: "change",
      listener: MockChangeListener | null,
    ) => {
      if (!listener) return;
      listeners.delete(listener);
      listenerOperations.push("remove");
    },
    addListener: (listener) => {
      if (!listener) return;
      listeners.add(listener);
      listenerOperations.push("add");
    },
    removeListener: (listener) => {
      if (!listener) return;
      listeners.delete(listener);
      listenerOperations.push("remove");
    },
    dispatchEvent: (event) => {
      for (const listener of listeners) {
        if (typeof listener === "function") {
          listener.call(mediaQueryList, event as MediaQueryListEvent);
        } else {
          listener.handleEvent(event);
        }
      }
      return !event.defaultPrevented;
    },
    setMatches(value) {
      matches = value;
    },
    fireChange() {
      const event = Object.assign(new Event("change"), {
        matches,
        media: mediaQueryList.media,
      }) as MediaQueryListEvent;
      for (const listener of listeners) {
        if (typeof listener === "function") {
          listener.call(mediaQueryList, event);
        } else {
          listener.handleEvent(event);
        }
      }
    },
    listenerCount: () => listeners.size,
    listenerOperations,
  };

  return mediaQueryList;
}
