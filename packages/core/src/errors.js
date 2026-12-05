export class DFSCoreError extends Error {
  constructor(message, options = {}) {
    super(message, options);
    this.name = new.target.name;
    this.code = options.code ?? "DFS_CORE_ERROR";
  }
}

export class AdapterError extends DFSCoreError {
  constructor(message, options = {}) {
    super(message, { ...options, code: options.code ?? "DFS_ADAPTER_ERROR" });
  }
}

export class AdapterNotFoundError extends AdapterError {
  constructor(name) {
    super(`Adapter "${name}" is not registered.`, { code: "DFS_ADAPTER_NOT_FOUND" });
  }
}

export class AdapterStateError extends AdapterError {
  constructor(name, state) {
    super(`Adapter "${name}" cannot perform this operation while in state "${state}".`, {
      code: "DFS_ADAPTER_INVALID_STATE"
    });
  }
}
