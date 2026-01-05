import mongoose from 'mongoose';
import XLSX from 'xlsx';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import config from './src/config/config.js';

// Import models
import RawMaterial from './src/models/rawMaterial.model.js';
import Process from './src/models/process.model.js';
import ProductAttribute from './src/models/productAttribute.model.js';
import Machine from './src/models/machine.model.js';
import YarnCatalog from './src/models/yarnManagement/yarnCatalog.model.js';
import YarnType from './src/models/yarnManagement/yarnType.model.js';
import CountSize from './src/models/yarnManagement/countSize.model.js';
import Blend from './src/models/yarnManagement/blend.model.js';
import Color from './src/models/yarnManagement/color.model.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// Read Excel file
const readExcelFile = (filePath) => {
  try {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);
    return data;
  } catch (error) {
    console.error(`❌ Error reading file ${filePath}:`, error.message);
    throw error;
  }
};

// Import Raw Materials
const importRawMaterials = async () => {
  console.log('\n📦 Importing Raw Materials...');
  const filePath = path.join(__dirname, '../Data/raw-materials_2025-12-16.xlsx');
  const data = readExcelFile(filePath);
  
  let created = 0;
  let failed = 0;
  const errors = [];

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    try {
      const material = {
        name: String(row['Name'] || '').trim(),
        groupName: String(row['Group Name'] || '').trim(),
        type: String(row['Type'] || '').trim(),
        description: String(row['Description'] || '').trim(),
        brand: String(row['Brand'] || '').trim(),
        countSize: String(row['Count/Size'] || '').trim(),
        material: String(row['Material'] || '').trim(),
        color: String(row['Color'] || '').trim(),
        shade: String(row['Shade'] || '').trim(),
        unit: String(row['Unit'] || '').trim(),
        mrp: String(row['MRP'] || '').trim(),
        hsnCode: String(row['HSN Code'] || '').trim(),
        gst: String(row['GST %'] || '').trim(),
        articleNo: String(row['Article No.'] || '').trim(),
        image: row['Image'] ? String(row['Image']).trim() : null,
      };

      // Validate required fields
      if (!material.name || !material.groupName || !material.type || !material.description) {
        throw new Error('Missing required fields');
      }

      await RawMaterial.create(material);
      created++;
      if ((i + 1) % 50 === 0) {
        console.log(`  Processed ${i + 1}/${data.length} raw materials...`);
      }
    } catch (error) {
      failed++;
      errors.push({
        row: i + 2,
        name: row['Name'] || 'N/A',
        error: error.message,
      });
    }
  }

  console.log(`✅ Raw Materials: ${created} created, ${failed} failed`);
  if (errors.length > 0 && errors.length <= 10) {
    console.log('  Errors:', errors);
  }
  return { created, failed, errors };
};

// Import Processes
const importProcesses = async () => {
  console.log('\n⚙️ Importing Processes...');
  const filePath = path.join(__dirname, '../Data/processes_2025-12-16.xlsx');
  const data = readExcelFile(filePath);
  
  let created = 0;
  let failed = 0;
  const errors = [];

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    try {
      const processData = {
        name: String(row['Process Name'] || row['Name'] || '').trim(),
        type: String(row['Type'] || '').trim(),
        description: String(row['Description'] || '').trim(),
        sortOrder: row['Sort Order'] ? Number(row['Sort Order']) : 0,
        status: row['Status'] && String(row['Status']).toLowerCase() === 'inactive' ? 'inactive' : 'active',
        image: row['Image'] ? String(row['Image']).trim() : null,
        steps: [],
      };

      // Handle steps if present (format: "Title | Description | Duration")
      if (row['Steps (Title | Description | Duration)'] || row['Steps']) {
        try {
          const stepsStr = String(row['Steps (Title | Description | Duration)'] || row['Steps'] || '');
          if (stepsStr.trim() && stepsStr.trim() !== 'na|na|0') {
            const stepParts = stepsStr.split('|').map(s => s.trim());
            if (stepParts.length >= 3 && stepParts[0] !== 'na') {
              processData.steps = [{
                stepTitle: stepParts[0],
                stepDescription: stepParts[1] || '',
                duration: Number(stepParts[2]) || 0,
              }];
            }
          }
        } catch (e) {
          // Ignore step parsing errors
        }
      }

      // Validate required fields
      if (!processData.name || !processData.type || !processData.description) {
        throw new Error('Missing required fields');
      }

      await Process.create(processData);
      created++;
      if ((i + 1) % 50 === 0) {
        console.log(`  Processed ${i + 1}/${data.length} processes...`);
      }
    } catch (error) {
      failed++;
      errors.push({
        row: i + 2,
        name: row['Name'] || 'N/A',
        error: error.message,
      });
    }
  }

  console.log(`✅ Processes: ${created} created, ${failed} failed`);
  if (errors.length > 0 && errors.length <= 10) {
    console.log('  Errors:', errors);
  }
  return { created, failed, errors };
};

// Import Attributes
const importAttributes = async () => {
  console.log('\n🏷️ Importing Attributes...');
  const filePath = path.join(__dirname, '../Data/attributes.xlsx');
  const data = readExcelFile(filePath);
  
  let created = 0;
  let failed = 0;
  const errors = [];

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    try {
      const validTypes = ['select', 'radio', 'checkbox', 'text', 'textarea'];
      const type = row['Type'] ? String(row['Type']).toLowerCase().trim() : 'select';
      
      if (!validTypes.includes(type)) {
        throw new Error(`Invalid type: ${row['Type']}. Must be one of: ${validTypes.join(', ')}`);
      }

      const attributeData = {
        name: String(row['Attribute Name'] || row['Name'] || '').trim(),
        type: type,
        sortOrder: row['Sort Order'] ? Number(row['Sort Order']) : 0,
        optionValues: [],
      };

      // Handle option values
      if (row['Values'] || row['Option Values']) {
        const valuesStr = String(row['Values'] || row['Option Values'] || '');
        if (valuesStr.trim()) {
          attributeData.optionValues = valuesStr
            .split(',')
            .map(value => value.trim())
            .filter(value => value)
            .map((name, index) => ({
              name,
              sortOrder: index,
              image: null,
            }));
        }
      }

      // Validate required fields
      if (!attributeData.name) {
        throw new Error('Missing attribute name');
      }

      await ProductAttribute.create(attributeData);
      created++;
      if ((i + 1) % 50 === 0) {
        console.log(`  Processed ${i + 1}/${data.length} attributes...`);
      }
    } catch (error) {
      failed++;
      errors.push({
        row: i + 2,
        name: row['Attribute Name'] || row['Name'] || 'N/A',
        error: error.message,
      });
    }
  }

  console.log(`✅ Attributes: ${created} created, ${failed} failed`);
  if (errors.length > 0 && errors.length <= 10) {
    console.log('  Errors:', errors);
  }
  return { created, failed, errors };
};

// Import Machines
const importMachines = async () => {
  console.log('\n🔧 Importing Machines...');
  const filePath = path.join(__dirname, '../Data/machines_2025-12-16.xlsx');
  const data = readExcelFile(filePath);
  
  let created = 0;
  let failed = 0;
  const errors = [];

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    try {
      // Parse dates
      const parseDate = (dateStr) => {
        if (!dateStr) return null;
        const date = new Date(dateStr);
        return isNaN(date.getTime()) ? null : date;
      };

      const machineData = {
        machineCode: String(row['Machine Code'] || row['MachineCode'] || '').trim(),
        machineNumber: String(row['Machine Number'] || row['MachineNumber'] || '').trim(),
        needleSize: String(row['Needle Size'] || row['NeedleSize'] || '').trim(),
        model: String(row['Model'] || '').trim(),
        floor: String(row['Floor'] || '').trim(),
        status: row['Status'] ? String(row['Status']).trim() : 'Idle',
        capacityPerShift: row['Capacity Per Shift'] || row['CapacityPerShift'] ? Number(row['Capacity Per Shift'] || row['CapacityPerShift']) : null,
        capacityPerDay: row['Capacity Per Day'] || row['CapacityPerDay'] ? Number(row['Capacity Per Day'] || row['CapacityPerDay']) : null,
        installationDate: parseDate(row['Installation Date'] || row['InstallationDate']),
        maintenanceRequirement: String(row['Maintenance Requirement'] || row['MaintenanceRequirement'] || '6 months').trim(),
        lastMaintenanceDate: parseDate(row['Last Maintenance Date'] || row['LastMaintenanceDate']),
        maintenanceNotes: row['Maintenance Notes'] || row['MaintenanceNotes'] ? String(row['Maintenance Notes'] || row['MaintenanceNotes']).trim() : null,
        isActive: row['Is Active'] !== undefined ? Boolean(row['Is Active']) : true,
      };

      // Validate status
      const validStatuses = ['Active', 'Under Maintenance', 'Idle'];
      if (!validStatuses.includes(machineData.status)) {
        machineData.status = 'Idle';
      }

      // Validate maintenance requirement
      const validMaintenanceReqs = ['1 month', '3 months', '6 months', '12 months'];
      if (!validMaintenanceReqs.includes(machineData.maintenanceRequirement)) {
        machineData.maintenanceRequirement = '6 months';
      }

      // Calculate next maintenance date if last maintenance date is provided
      if (machineData.lastMaintenanceDate && machineData.maintenanceRequirement) {
        const machine = new Machine(machineData);
        machineData.nextMaintenanceDate = machine.calculateNextMaintenanceDate(
          machineData.lastMaintenanceDate,
          machineData.maintenanceRequirement
        );
      }

      // Validate required fields
      if (!machineData.machineCode || !machineData.machineNumber || !machineData.installationDate) {
        throw new Error('Missing required fields (machineCode, machineNumber, installationDate)');
      }

      // Skip if already exists (don't throw error, just skip)
      const existingByCode = await Machine.findOne({ machineCode: machineData.machineCode });
      if (existingByCode) {
        throw new Error(`SKIP: Machine code ${machineData.machineCode} already exists`);
      }

      const existingByNumber = await Machine.findOne({ machineNumber: machineData.machineNumber });
      if (existingByNumber) {
        throw new Error(`SKIP: Machine number ${machineData.machineNumber} already exists`);
      }

      await Machine.create(machineData);
      created++;
      if ((i + 1) % 50 === 0) {
        console.log(`  Processed ${i + 1}/${data.length} machines...`);
      }
    } catch (error) {
      failed++;
      errors.push({
        row: i + 2,
        machineCode: row['Machine Code'] || row['MachineCode'] || 'N/A',
        error: error.message,
      });
    }
  }

  console.log(`✅ Machines: ${created} created, ${failed} failed`);
  if (errors.length > 0 && errors.length <= 10) {
    console.log('  Errors:', errors);
  }
  return { created, failed, errors };
};

// Helper function to convert IDs to embedded objects for YarnCatalog
const convertIdsToEmbedded = async (data) => {
  const processedData = { ...data };

  // Convert yarnType ID to embedded object
  if (processedData.yarnType) {
    const yarnType = await YarnType.findById(processedData.yarnType).lean();
    if (!yarnType) {
      throw new Error(`Yarn type with ID ${processedData.yarnType} not found`);
    }
    processedData.yarnType = {
      _id: yarnType._id,
      name: yarnType.name,
      status: yarnType.status || 'active',
    };
  }

  // Convert countSize ID to embedded object
  if (processedData.countSize) {
    const countSize = await CountSize.findById(processedData.countSize).lean();
    if (!countSize) {
      throw new Error(`Count size with ID ${processedData.countSize} not found`);
    }
    processedData.countSize = {
      _id: countSize._id,
      name: countSize.name,
      status: countSize.status || 'active',
    };
  }

  // Convert blend ID to embedded object
  if (processedData.blend) {
    const blend = await Blend.findById(processedData.blend).lean();
    if (!blend) {
      throw new Error(`Blend with ID ${processedData.blend} not found`);
    }
    processedData.blend = {
      _id: blend._id,
      name: blend.name,
      composition: blend.composition || {},
      status: blend.status || 'active',
    };
  }

  // Convert colorFamily ID to embedded object (optional)
  if (processedData.colorFamily) {
    const color = await Color.findById(processedData.colorFamily).lean();
    if (color) {
      processedData.colorFamily = {
        _id: color._id,
        name: color.name,
        colorCode: color.colorCode,
        status: color.status || 'active',
      };
    } else {
      delete processedData.colorFamily;
    }
  }

  return processedData;
};

// Import Yarn Catalogs
const importYarnCatalogs = async () => {
  console.log('\n🧵 Importing Yarn Catalogs...');
  const filePath = path.join(__dirname, '../Data/yarn-catalogs.xlsx');
  const data = readExcelFile(filePath);
  
  let created = 0;
  let failed = 0;
  const errors = [];

  // Collect unique master data with both IDs and Names
  const yarnTypeMap = new Map(); // oldId -> { name, newId }
  const countSizeMap = new Map(); // oldId -> { name, newId }
  const blendMap = new Map(); // oldId -> { name, newId }

  data.forEach(row => {
    const yarnTypeId = String(row['Yarn Type ID'] || row['Yarn Type'] || row['YarnType'] || '').trim();
    const yarnTypeName = String(row['Yarn Type Name'] || row['Yarn Type Name'] || '').trim();
    if (yarnTypeId && yarnTypeName) {
      yarnTypeMap.set(yarnTypeId, { name: yarnTypeName });
    }

    const countSizeId = String(row['Count Size ID'] || row['Count Size'] || row['CountSize'] || '').trim();
    const countSizeName = String(row['Count Size Name'] || row['Count Size Name'] || '').trim();
    if (countSizeId && countSizeName) {
      countSizeMap.set(countSizeId, { name: countSizeName });
    }

    const blendId = String(row['Blend ID'] || row['Blend'] || '').trim();
    const blendName = String(row['Blend Name'] || row['Blend Name'] || '').trim();
    if (blendId && blendName) {
      blendMap.set(blendId, { name: blendName });
    }
  });

  // Check which IDs exist, create missing ones
  const uniqueYarnTypeIds = Array.from(yarnTypeMap.keys());
  const uniqueCountSizeIds = Array.from(countSizeMap.keys());
  const uniqueBlendIds = Array.from(blendMap.keys());

  const [existingYarnTypes, existingCountSizes, existingBlends] = await Promise.all([
    YarnType.find({ _id: { $in: uniqueYarnTypeIds.map(id => mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : null).filter(Boolean) } }).select('_id name').lean(),
    CountSize.find({ _id: { $in: uniqueCountSizeIds.map(id => mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : null).filter(Boolean) } }).select('_id name').lean(),
    Blend.find({ _id: { $in: uniqueBlendIds.map(id => mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : null).filter(Boolean) } }).select('_id name').lean(),
  ]);

  const existingYarnTypeIds = new Set(existingYarnTypes.map(yt => yt._id.toString()));
  const existingCountSizeIds = new Set(existingCountSizes.map(cs => cs._id.toString()));
  const existingBlendIds = new Set(existingBlends.map(b => b._id.toString()));

  // Create missing yarn types
  let yarnTypesCreated = 0;
  for (const [oldId, data] of yarnTypeMap.entries()) {
    if (!existingYarnTypeIds.has(oldId)) {
      try {
        // Check if yarn type with this name already exists
        let yarnType = await YarnType.findOne({ name: data.name });
        if (!yarnType) {
          yarnType = await YarnType.create({ name: data.name, status: 'active' });
          yarnTypesCreated++;
        }
        data.newId = yarnType._id.toString();
      } catch (error) {
        console.log(`  Warning: Could not create yarn type "${data.name}": ${error.message}`);
      }
    } else {
      const existing = existingYarnTypes.find(yt => yt._id.toString() === oldId);
      data.newId = existing._id.toString();
    }
  }

  // Create missing count sizes
  let countSizesCreated = 0;
  for (const [oldId, data] of countSizeMap.entries()) {
    if (!existingCountSizeIds.has(oldId)) {
      try {
        // Check if count size with this name already exists
        let countSize = await CountSize.findOne({ name: data.name });
        if (!countSize) {
          countSize = await CountSize.create({ name: data.name, status: 'active' });
          countSizesCreated++;
        }
        data.newId = countSize._id.toString();
      } catch (error) {
        console.log(`  Warning: Could not create count size "${data.name}": ${error.message}`);
      }
    } else {
      const existing = existingCountSizes.find(cs => cs._id.toString() === oldId);
      data.newId = existing._id.toString();
    }
  }

  // Create missing blends
  let blendsCreated = 0;
  for (const [oldId, data] of blendMap.entries()) {
    if (!existingBlendIds.has(oldId)) {
      try {
        // Check if blend with this name already exists
        let blend = await Blend.findOne({ name: data.name });
        if (!blend) {
          blend = await Blend.create({ name: data.name, status: 'active' });
          blendsCreated++;
        }
        data.newId = blend._id.toString();
      } catch (error) {
        console.log(`  Warning: Could not create blend "${data.name}": ${error.message}`);
      }
    } else {
      const existing = existingBlends.find(b => b._id.toString() === oldId);
      data.newId = existing._id.toString();
    }
  }

  console.log(`  Created ${yarnTypesCreated} yarn types, ${countSizesCreated} count sizes, ${blendsCreated} blends`);
  console.log(`  Using ${yarnTypeMap.size} yarn types, ${countSizeMap.size} count sizes, ${blendMap.size} blends`);

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const oldYarnTypeId = String(row['Yarn Type ID'] || row['Yarn Type'] || row['YarnType'] || '').trim();
    const oldCountSizeId = String(row['Count Size ID'] || row['Count Size'] || row['CountSize'] || '').trim();
    const oldBlendId = String(row['Blend ID'] || row['Blend'] || '').trim();
    try {
      // Get new IDs from maps
      const yarnTypeData = yarnTypeMap.get(oldYarnTypeId);
      const countSizeData = countSizeMap.get(oldCountSizeId);
      const blendData = blendMap.get(oldBlendId);

      if (!yarnTypeData || !yarnTypeData.newId) {
        throw new Error(`Yarn type ID ${oldYarnTypeId} not found or could not be created`);
      }
      if (!countSizeData || !countSizeData.newId) {
        throw new Error(`Count size ID ${oldCountSizeId} not found or could not be created`);
      }
      if (!blendData || !blendData.newId) {
        throw new Error(`Blend ID ${oldBlendId} not found or could not be created`);
      }

      const yarnTypeId = yarnTypeData.newId;
      const countSizeId = countSizeData.newId;
      const blendId = blendData.newId;

      const yarnCatalogData = {
        yarnName: row['Yarn Name'] || row['YarnName'] ? String(row['Yarn Name'] || row['YarnName']).trim() : undefined,
        yarnType: yarnTypeId,
        yarnSubtype: row['Yarn Subtype ID'] || row['Yarn Subtype'] || row['YarnSubtype'] ? String(row['Yarn Subtype ID'] || row['Yarn Subtype'] || row['YarnSubtype']).trim() : undefined,
        countSize: countSizeId,
        blend: blendId,
        colorFamily: row['Color Family ID'] || row['Color Family'] || row['ColorFamily'] ? String(row['Color Family ID'] || row['Color Family'] || row['ColorFamily']).trim() : undefined,
        pantonShade: row['Pantone Shade'] || row['Panton Shade'] || row['PantonShade'] ? String(row['Pantone Shade'] || row['Panton Shade'] || row['PantonShade']).trim() : undefined,
        pantonName: row['Pantone Name'] || row['Panton Name'] || row['PantonName'] ? String(row['Pantone Name'] || row['Panton Name'] || row['PantonName']).trim() : undefined,
        season: row['Season'] ? String(row['Season']).trim() : undefined,
        gst: row['GST'] !== undefined && row['GST'] !== null && row['GST'] !== '' ? Number(row['GST']) : undefined,
        remark: row['Remark'] ? String(row['Remark']).trim() : undefined,
        hsnCode: row['HSN Code'] || row['HSNCode'] ? String(row['HSN Code'] || row['HSNCode']).trim().toUpperCase() : undefined,
        minQuantity: row['Min Quantity'] || row['MinQuantity'] !== undefined ? Number(row['Min Quantity'] || row['MinQuantity']) : undefined,
        status: row['Status'] && String(row['Status']).toLowerCase() === 'inactive' ? 'inactive' : row['Status'] && String(row['Status']).toLowerCase() === 'suspended' ? 'suspended' : 'active',
      };

      // Remove undefined fields
      Object.keys(yarnCatalogData).forEach(key => {
        if (yarnCatalogData[key] === undefined) {
          delete yarnCatalogData[key];
        }
      });

      // Convert IDs to embedded objects
      const processedData = await convertIdsToEmbedded(yarnCatalogData);

      // Check for yarnName conflicts (if provided)
      if (processedData.yarnName && await YarnCatalog.isYarnNameTaken(processedData.yarnName)) {
        throw new Error(`Yarn catalog name "${processedData.yarnName}" already taken`);
      }

      await YarnCatalog.create(processedData);
      created++;
      if ((i + 1) % 100 === 0) {
        console.log(`  Processed ${i + 1}/${data.length} yarn catalogs...`);
      }
    } catch (error) {
      failed++;
      errors.push({
        row: i + 2,
        yarnName: row['Yarn Name'] || row['YarnName'] || 'N/A',
        yarnTypeId: oldYarnTypeId || 'N/A',
        countSizeId: oldCountSizeId || 'N/A',
        blendId: oldBlendId || 'N/A',
        error: error.message,
      });
    }
  }

  console.log(`✅ Yarn Catalogs: ${created} created, ${failed} failed`);
  if (errors.length > 0 && errors.length <= 10) {
    console.log('  Errors:', errors);
  } else if (errors.length > 10) {
    console.log(`  First 10 errors:`, errors.slice(0, 10));
  }
  return { created, failed, errors };
};

// Main function
const main = async () => {
  try {
    await connectDB();

    const results = {
      rawMaterials: await importRawMaterials(),
      processes: await importProcesses(),
      attributes: await importAttributes(),
      machines: await importMachines(),
      yarnCatalogs: await importYarnCatalogs(),
    };

    console.log('\n📊 Import Summary:');
    console.log('='.repeat(50));
    console.log(`Raw Materials:    ${results.rawMaterials.created} created, ${results.rawMaterials.failed} failed`);
    console.log(`Processes:        ${results.processes.created} created, ${results.processes.failed} failed`);
    console.log(`Attributes:       ${results.attributes.created} created, ${results.attributes.failed} failed`);
    console.log(`Machines:         ${results.machines.created} created, ${results.machines.failed} failed`);
    console.log(`Yarn Catalogs:    ${results.yarnCatalogs.created} created, ${results.yarnCatalogs.failed} failed`);
    console.log('='.repeat(50));

    const totalCreated = Object.values(results).reduce((sum, r) => sum + r.created, 0);
    const totalFailed = Object.values(results).reduce((sum, r) => sum + r.failed, 0);
    console.log(`\nTotal: ${totalCreated} created, ${totalFailed} failed`);

    await mongoose.connection.close();
    console.log('\n✅ Import completed!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Import failed:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

main();

