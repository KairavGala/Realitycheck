import { SimulationModel } from '@/types/simulation';

/**
 * In-memory model registry.
 * Maps scenario/model IDs to their corresponding executable SimulationModel implementations.
 */
class ModelRegistry {
  private models: Map<string, SimulationModel> = new Map();

  /**
   * Registers a simulation model in the engine.
   * Throws an error if the model or its ID is invalid.
   */
  public registerModel(model: SimulationModel): void {
    if (!model || typeof model !== 'object') {
      throw new Error('Cannot register invalid model: model must be an object.');
    }
    if (!model.id || typeof model.id !== 'string') {
      throw new Error('Cannot register model: model must possess a non-empty string "id".');
    }
    if (typeof model.execute !== 'function') {
      throw new Error(`Cannot register model "${model.id}": execute must be a function.`);
    }

    this.models.set(model.id, model);
  }

  /**
   * Unregisters a simulation model by its ID.
   * Returns true if a model was removed, false otherwise.
   */
  public unregisterModel(id: string): boolean {
    return this.models.delete(id);
  }

  /**
   * Retrieves a registered simulation model by its ID.
   */
  public getModel(id: string): SimulationModel | undefined {
    return this.models.get(id);
  }

  /**
   * Checks whether a model is currently registered.
   */
  public hasModel(id: string): boolean {
    return this.models.has(id);
  }

  /**
   * Returns an array of all registered model IDs.
   */
  public getRegisteredModelIds(): string[] {
    return Array.from(this.models.keys());
  }

  /**
   * Clears all registered models from the registry.
   */
  public clearRegistry(): void {
    this.models.clear();
  }
}

// Global registry singleton
export const modelRegistry = new ModelRegistry();

// Exported functional convenience wrappers
export const registerModel = (model: SimulationModel): void => modelRegistry.registerModel(model);
export const unregisterModel = (id: string): boolean => modelRegistry.unregisterModel(id);
export const getModel = (id: string): SimulationModel | undefined => modelRegistry.getModel(id);
export const hasModel = (id: string): boolean => modelRegistry.hasModel(id);
export const getRegisteredModelIds = (): string[] => modelRegistry.getRegisteredModelIds();
export const clearRegistry = (): void => modelRegistry.clearRegistry();
