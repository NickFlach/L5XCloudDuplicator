import { parseString, Builder } from 'xml2js';

export interface L5XValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface ParsedL5XStructure {
  project: {
    name: string;
    version: string;
  };
  modules: Array<{
    name: string;
    type: string;
    catalogNumber: string;
  }>;
  tags: Array<{
    name: string;
    dataType: string;
    description?: string;
    address?: string;
  }>;
  programs: Array<{
    name: string;
    routines: Array<{
      name: string;
      type: string;
    }>;
  }>;
}

export class L5XParser {
  async validateL5XFile(xmlContent: string): Promise<L5XValidationResult> {
    const result: L5XValidationResult = {
      isValid: true,
      errors: [],
      warnings: []
    };

    try {
      const parsed = await this.parseXML(xmlContent);
      
      // Check for required L5X structure
      if (!parsed.RSLogix5000Content) {
        result.isValid = false;
        result.errors.push("Invalid L5X file: Missing RSLogix5000Content root element");
        return result;
      }

      const content = parsed.RSLogix5000Content;
      
      // Validate schema version
      if (!content.$ || !content.$.SchemaRevision) {
        result.warnings.push("Schema revision not specified");
      }

      // Check for required sections
      if (!content.Controller || !Array.isArray(content.Controller) || content.Controller.length === 0) {
        result.isValid = false;
        result.errors.push("No Controller section found");
        return result;
      }

      const controller = content.Controller[0];
      
      // Validate controller properties
      if (!controller.$ || !controller.$.Name) {
        result.errors.push("Controller name is required");
        result.isValid = false;
      }

      if (!controller.$ || !controller.$.ProcessorType) {
        result.warnings.push("Processor type not specified");
      }

      // Check for modules section
      if (!controller.Modules || !Array.isArray(controller.Modules)) {
        result.warnings.push("No Modules section found");
      }

      // Check for tags section
      if (!controller.Tags || !Array.isArray(controller.Tags)) {
        result.warnings.push("No Tags section found");
      }

      // Check for programs section
      if (!controller.Programs || !Array.isArray(controller.Programs)) {
        result.warnings.push("No Programs section found");
      }

    } catch (error) {
      result.isValid = false;
      result.errors.push(`XML parsing error: ${error.message}`);
    }

    return result;
  }

  async parseL5XStructure(xmlContent: string): Promise<ParsedL5XStructure> {
    const parsed = await this.parseXML(xmlContent);
    const content = parsed.RSLogix5000Content;
    const controller = content.Controller[0];

    const structure: ParsedL5XStructure = {
      project: {
        name: controller.$.Name || "Unknown",
        version: content.$.SchemaRevision || "Unknown"
      },
      modules: [],
      tags: [],
      programs: []
    };

    // Parse modules
    if (controller.Modules && controller.Modules[0] && controller.Modules[0].Module) {
      structure.modules = controller.Modules[0].Module.map((module: any) => ({
        name: module.$.Name || "",
        type: module.$.CatalogNumber || "",
        catalogNumber: module.$.CatalogNumber || ""
      }));
    }

    // Parse tags
    if (controller.Tags && controller.Tags[0] && controller.Tags[0].Tag) {
      structure.tags = controller.Tags[0].Tag.map((tag: any) => ({
        name: tag.$.Name || "",
        dataType: tag.$.DataType || "",
        description: tag.Description ? tag.Description[0] : undefined,
        address: tag.$.ExternalAccess || undefined
      }));
    }

    // Parse programs
    if (controller.Programs && controller.Programs[0] && controller.Programs[0].Program) {
      structure.programs = controller.Programs[0].Program.map((program: any) => ({
        name: program.$.Name || "",
        routines: program.Routines && program.Routines[0] && program.Routines[0].Routine 
          ? program.Routines[0].Routine.map((routine: any) => ({
              name: routine.$.Name || "",
              type: routine.$.Type || ""
            }))
          : []
      }));
    }

    return structure;
  }

  async duplicateL5XLogic(
    templateXml: string, 
    devices: Array<{name: string, tagName: string, description: string, ioAddress: string, deviceType: string}>,
    options: {includeDescriptions: boolean, generateDocumentation: boolean}
  ): Promise<string> {
    const parsed = await this.parseXML(templateXml);
    const content = parsed.RSLogix5000Content;
    const controller = content.Controller[0];

    // Create new tags for each device
    if (!controller.Tags) {
      controller.Tags = [{ Tag: [] }];
    }

    if (!controller.Tags[0]) {
      controller.Tags[0] = { Tag: [] };
    }

    if (!controller.Tags[0].Tag) {
      controller.Tags[0].Tag = [];
    }

    // Add device tags
    for (const device of devices) {
      const dataType = this.getDataTypeForDevice(device.deviceType);
      const tag = {
        $: {
          Name: device.tagName,
          DataType: dataType,
          Radix: "Decimal",
          Constant: "false",
          ExternalAccess: "Read/Write"
        }
      };

      if (options.includeDescriptions && device.description) {
        tag['Description'] = [device.description];
      }

      controller.Tags[0].Tag.push(tag);
    }

    // Create I/O configuration for devices
    if (!controller.Modules) {
      controller.Modules = [{ Module: [] }];
    }

    // Generate new XML
    const builder = new Builder({
      xmldec: { version: '1.0', encoding: 'UTF-8' },
      renderOpts: { pretty: true, indent: '  ' }
    });

    return builder.buildObject(parsed);
  }

  private async parseXML(xmlContent: string): Promise<any> {
    return new Promise((resolve, reject) => {
      parseString(xmlContent, { 
        explicitArray: true,
        mergeAttrs: false,
        explicitCharkey: false,
        trim: true
      }, (err, result) => {
        if (err) {
          reject(err);
        } else {
          resolve(result);
        }
      });
    });
  }

  private getDataTypeForDevice(deviceType: string): string {
    switch (deviceType) {
      case 'digital_input':
      case 'digital_output':
        return 'BOOL';
      case 'analog_input':
      case 'analog_output':
        return 'REAL';
      default:
        return 'BOOL';
    }
  }
}

export const l5xParser = new L5XParser();
