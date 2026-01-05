import httpStatus from 'http-status';
import mongoose from 'mongoose';
import { YarnCatalog, YarnType, CountSize, Color, Blend } from '../../models/index.js';
import ApiError from '../../utils/ApiError.js';

/**
 * Convert IDs to embedded objects for yarn catalog
 * @param {Object} yarnCatalogBody
 * @returns {Promise<Object>}
 */
const convertIdsToEmbedded = async (yarnCatalogBody) => {
  const processedBody = { ...yarnCatalogBody };
  
  // Convert yarnType ID to embedded object
  if (processedBody.yarnType) {
    const isObjectId = mongoose.Types.ObjectId.isValid(processedBody.yarnType) || 
                      (typeof processedBody.yarnType === 'string' && mongoose.Types.ObjectId.isValid(processedBody.yarnType)) ||
                      (processedBody.yarnType && typeof processedBody.yarnType === 'object' && !processedBody.yarnType.name);
    
    if (isObjectId) {
      try {
        const yarnTypeId = mongoose.Types.ObjectId.isValid(processedBody.yarnType) 
          ? processedBody.yarnType 
          : new mongoose.Types.ObjectId(processedBody.yarnType);
        const yarnType = await YarnType.findById(yarnTypeId);
        
        if (yarnType) {
          processedBody.yarnType = {
            _id: yarnType._id,
            name: yarnType.name,
            status: yarnType.status,
          };
        } else {
          throw new ApiError(httpStatus.BAD_REQUEST, `Yarn type with ID ${yarnTypeId} not found`);
        }
      } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(httpStatus.BAD_REQUEST, `Invalid yarn type ID: ${processedBody.yarnType}`);
      }
    }
  }
  
  // Convert countSize ID to embedded object
  if (processedBody.countSize) {
    const isObjectId = mongoose.Types.ObjectId.isValid(processedBody.countSize) || 
                      (typeof processedBody.countSize === 'string' && mongoose.Types.ObjectId.isValid(processedBody.countSize)) ||
                      (processedBody.countSize && typeof processedBody.countSize === 'object' && !processedBody.countSize.name);
    
    if (isObjectId) {
      try {
        const countSizeId = mongoose.Types.ObjectId.isValid(processedBody.countSize) 
          ? processedBody.countSize 
          : new mongoose.Types.ObjectId(processedBody.countSize);
        const countSize = await CountSize.findById(countSizeId);
        
        if (countSize) {
          processedBody.countSize = {
            _id: countSize._id,
            name: countSize.name,
            status: countSize.status,
          };
        } else {
          throw new ApiError(httpStatus.BAD_REQUEST, `Count size with ID ${countSizeId} not found`);
        }
      } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(httpStatus.BAD_REQUEST, `Invalid count size ID: ${processedBody.countSize}`);
      }
    }
  }
  
  // Convert blend ID to embedded object
  if (processedBody.blend) {
    const isObjectId = mongoose.Types.ObjectId.isValid(processedBody.blend) || 
                      (typeof processedBody.blend === 'string' && mongoose.Types.ObjectId.isValid(processedBody.blend)) ||
                      (processedBody.blend && typeof processedBody.blend === 'object' && !processedBody.blend.name);
    
    if (isObjectId) {
      try {
        const blendId = mongoose.Types.ObjectId.isValid(processedBody.blend) 
          ? processedBody.blend 
          : new mongoose.Types.ObjectId(processedBody.blend);
        const blend = await Blend.findById(blendId);
        
        if (blend) {
          processedBody.blend = {
            _id: blend._id,
            name: blend.name,
            status: blend.status,
          };
        } else {
          throw new ApiError(httpStatus.BAD_REQUEST, `Blend with ID ${blendId} not found`);
        }
      } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(httpStatus.BAD_REQUEST, `Invalid blend ID: ${processedBody.blend}`);
      }
    }
  }
  
  // Convert colorFamily ID to embedded object
  if (processedBody.colorFamily) {
    const isObjectId = mongoose.Types.ObjectId.isValid(processedBody.colorFamily) || 
                      (typeof processedBody.colorFamily === 'string' && mongoose.Types.ObjectId.isValid(processedBody.colorFamily)) ||
                      (processedBody.colorFamily && typeof processedBody.colorFamily === 'object' && !processedBody.colorFamily.name);
    
    if (isObjectId) {
      try {
        const colorId = mongoose.Types.ObjectId.isValid(processedBody.colorFamily) 
          ? processedBody.colorFamily 
          : new mongoose.Types.ObjectId(processedBody.colorFamily);
        const color = await Color.findById(colorId);
        
        if (color) {
          processedBody.colorFamily = {
            _id: color._id,
            name: color.name,
            colorCode: color.colorCode,
            status: color.status,
          };
        } else {
          throw new ApiError(httpStatus.BAD_REQUEST, `Color with ID ${colorId} not found`);
        }
      } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(httpStatus.BAD_REQUEST, `Invalid color ID: ${processedBody.colorFamily}`);
      }
    }
  }
  
  // Convert yarnSubtype ID to embedded object (from YarnType details)
  // Note: yarnType must be converted first (above)
  if (processedBody.yarnSubtype && processedBody.yarnType) {
    const isObjectId = mongoose.Types.ObjectId.isValid(processedBody.yarnSubtype) || 
                      (typeof processedBody.yarnSubtype === 'string' && mongoose.Types.ObjectId.isValid(processedBody.yarnSubtype)) ||
                      (processedBody.yarnSubtype && typeof processedBody.yarnSubtype === 'object' && !processedBody.yarnSubtype.subtype);
    
    if (isObjectId) {
      try {
        // Get yarnType ID - it should already be converted to embedded object above
        let yarnTypeId;
        if (processedBody.yarnType._id) {
          yarnTypeId = processedBody.yarnType._id;
        } else if (mongoose.Types.ObjectId.isValid(processedBody.yarnType)) {
          yarnTypeId = processedBody.yarnType;
        } else if (typeof processedBody.yarnType === 'string' && mongoose.Types.ObjectId.isValid(processedBody.yarnType)) {
          yarnTypeId = new mongoose.Types.ObjectId(processedBody.yarnType);
        } else {
          throw new ApiError(httpStatus.BAD_REQUEST, 'Invalid yarn type for yarn subtype conversion');
        }
        
        const yarnType = await YarnType.findById(yarnTypeId);
        
        if (yarnType && yarnType.details) {
          const subtypeId = mongoose.Types.ObjectId.isValid(processedBody.yarnSubtype) 
            ? processedBody.yarnSubtype 
            : new mongoose.Types.ObjectId(processedBody.yarnSubtype);
          
          const subtypeDetail = yarnType.details.find(d => d._id.toString() === subtypeId.toString());
          
          if (subtypeDetail) {
            processedBody.yarnSubtype = {
              _id: subtypeDetail._id,
              subtype: subtypeDetail.subtype,
              countSize: subtypeDetail.countSize || [],
            };
          } else {
            throw new ApiError(httpStatus.BAD_REQUEST, `Yarn subtype with ID ${subtypeId} not found in yarn type ${yarnTypeId}`);
          }
        } else {
          throw new ApiError(httpStatus.BAD_REQUEST, `Yarn type ${yarnTypeId} not found or has no details`);
        }
      } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(httpStatus.BAD_REQUEST, `Invalid yarn subtype ID: ${processedBody.yarnSubtype}`);
      }
    }
  }
  
  return processedBody;
};

/**
 * Create a yarn catalog
 * @param {Object} yarnCatalogBody
 * @returns {Promise<YarnCatalog>}
 */
export const createYarnCatalog = async (yarnCatalogBody) => {
  // Convert IDs to embedded objects
  const processedBody = await convertIdsToEmbedded(yarnCatalogBody);
  
  // Check if yarnName is taken (if provided)
  if (processedBody.yarnName && await YarnCatalog.isYarnNameTaken(processedBody.yarnName)) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Yarn catalog name already taken');
  }
  
  return YarnCatalog.create(processedBody);
};

/**
 * Query for yarn catalogs
 * @param {Object} filter - Mongo filter
 * @param {Object} options - Query options
 * @param {string} [options.sortBy] - Sort option in the format: sortField:(desc|asc)
 * @param {number} [options.limit] - Maximum number of results per page (default = 10)
 * @param {number} [options.page] - Current page (default = 1)
 * @returns {Promise<QueryResult>}
 */
export const queryYarnCatalogs = async (filter, options) => {
  const yarnCatalogs = await YarnCatalog.paginate(filter, options);
  return yarnCatalogs;
};

/**
 * Get yarn catalog by id
 * @param {ObjectId} id
 * @returns {Promise<YarnCatalog>}
 */
export const getYarnCatalogById = async (id) => {
  return YarnCatalog.findById(id);
};

/**
 * Update yarn catalog by id
 * @param {ObjectId} yarnCatalogId
 * @param {Object} updateBody
 * @returns {Promise<YarnCatalog>}
 */
export const updateYarnCatalogById = async (yarnCatalogId, updateBody) => {
  const yarnCatalog = await getYarnCatalogById(yarnCatalogId);
  if (!yarnCatalog) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Yarn catalog not found');
  }
  
  // Convert IDs to embedded objects
  const processedBody = await convertIdsToEmbedded(updateBody);
  
  // Check if yarnName is taken (if being updated)
  if (processedBody.yarnName && (await YarnCatalog.isYarnNameTaken(processedBody.yarnName, yarnCatalogId))) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'Yarn catalog name already taken');
  }
  
  Object.assign(yarnCatalog, processedBody);
  await yarnCatalog.save();
  return yarnCatalog;
};

/**
 * Delete yarn catalog by id
 * @param {ObjectId} yarnCatalogId
 * @returns {Promise<YarnCatalog>}
 */
export const deleteYarnCatalogById = async (yarnCatalogId) => {
  const yarnCatalog = await getYarnCatalogById(yarnCatalogId);
  if (!yarnCatalog) {
    throw new ApiError(httpStatus.NOT_FOUND, 'Yarn catalog not found');
  }
  await yarnCatalog.deleteOne();
  return yarnCatalog;
};

/**
 * Bulk import yarn catalogs with batch processing
 * @param {Array} yarnCatalogs - Array of yarn catalog objects
 * @param {number} batchSize - Number of yarn catalogs to process in each batch
 * @returns {Promise<Object>} - Results of the bulk import operation
 */
export const bulkImportYarnCatalogs = async (yarnCatalogs, batchSize = 50) => {
  const results = {
    total: yarnCatalogs.length,
    created: 0,
    updated: 0,
    failed: 0,
    errors: [],
    processingTime: 0,
    validation: {
      missingYarnTypes: [],
      missingCountSizes: [],
      missingBlends: [],
    },
  };

  const startTime = Date.now();

  try {
    // Validate input size
    if (yarnCatalogs.length > 1000) {
      throw new Error('Maximum 1000 yarn catalogs allowed per request');
    }

    // Pre-validate: Collect all unique IDs and check if they exist
    const uniqueYarnTypeIds = [...new Set(yarnCatalogs.map(c => c.yarnType).filter(Boolean))];
    const uniqueCountSizeIds = [...new Set(yarnCatalogs.map(c => c.countSize).filter(Boolean))];
    const uniqueBlendIds = [...new Set(yarnCatalogs.map(c => c.blend).filter(Boolean))];

    // Check which yarn types exist
    const existingYarnTypes = await YarnType.find({ 
      _id: { $in: uniqueYarnTypeIds.map(id => mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : null).filter(Boolean) }
    }).select('_id').lean();
    
    const existingYarnTypeIds = new Set(existingYarnTypes.map(yt => yt._id.toString()));
    const missingYarnTypeIds = uniqueYarnTypeIds.filter(id => {
      if (!mongoose.Types.ObjectId.isValid(id)) return true;
      return !existingYarnTypeIds.has(id);
    });

    // Check which count sizes exist
    const existingCountSizes = await CountSize.find({ 
      _id: { $in: uniqueCountSizeIds.map(id => mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : null).filter(Boolean) }
    }).select('_id').lean();
    
    const existingCountSizeIds = new Set(existingCountSizes.map(cs => cs._id.toString()));
    const missingCountSizeIds = uniqueCountSizeIds.filter(id => {
      if (!mongoose.Types.ObjectId.isValid(id)) return true;
      return !existingCountSizeIds.has(id);
    });

    // Check which blends exist
    const existingBlends = await Blend.find({ 
      _id: { $in: uniqueBlendIds.map(id => mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : null).filter(Boolean) }
    }).select('_id').lean();
    
    const existingBlendIds = new Set(existingBlends.map(b => b._id.toString()));
    const missingBlendIds = uniqueBlendIds.filter(id => {
      if (!mongoose.Types.ObjectId.isValid(id)) return true;
      return !existingBlendIds.has(id);
    });

    // Store validation results
    results.validation.missingYarnTypes = missingYarnTypeIds;
    results.validation.missingCountSizes = missingCountSizeIds;
    results.validation.missingBlends = missingBlendIds;

    // Log validation warnings
    if (missingYarnTypeIds.length > 0) {
      console.warn(`[Bulk Import Validation] ${missingYarnTypeIds.length} missing yarn type IDs:`, missingYarnTypeIds.slice(0, 10));
    }
    if (missingCountSizeIds.length > 0) {
      console.warn(`[Bulk Import Validation] ${missingCountSizeIds.length} missing count size IDs:`, missingCountSizeIds.slice(0, 10));
    }
    if (missingBlendIds.length > 0) {
      console.warn(`[Bulk Import Validation] ${missingBlendIds.length} missing blend IDs:`, missingBlendIds.slice(0, 10));
    }

    // Process yarn catalogs in batches
    for (let i = 0; i < yarnCatalogs.length; i += batchSize) {
      const batch = yarnCatalogs.slice(i, i + batchSize);
      const batchStartTime = Date.now();
      
      try {
        const batchPromises = batch.map(async (yarnCatalogData, batchIndex) => {
          const globalIndex = i + batchIndex;
          
          try {
            const hasId = yarnCatalogData.id && yarnCatalogData.id.trim() !== '';
            
            // Validate required fields
            if (!yarnCatalogData.yarnType) {
              throw new Error('Yarn type is required');
            }
            if (!yarnCatalogData.countSize) {
              throw new Error('Count size is required');
            }
            if (!yarnCatalogData.blend) {
              throw new Error('Blend is required');
            }

            const rawData = {
              yarnName: yarnCatalogData.yarnName?.trim() || undefined,
              yarnType: yarnCatalogData.yarnType,
              yarnSubtype: yarnCatalogData.yarnSubtype || undefined,
              countSize: yarnCatalogData.countSize,
              blend: yarnCatalogData.blend,
              colorFamily: yarnCatalogData.colorFamily || undefined,
              pantonShade: yarnCatalogData.pantonShade?.trim() || undefined,
              pantonName: yarnCatalogData.pantonName?.trim() || undefined,
              season: yarnCatalogData.season?.trim() || undefined,
              gst: yarnCatalogData.gst !== undefined ? Number(yarnCatalogData.gst) : undefined,
              remark: yarnCatalogData.remark?.trim() || undefined,
              hsnCode: yarnCatalogData.hsnCode?.trim()?.toUpperCase() || undefined,
              minQuantity: yarnCatalogData.minQuantity !== undefined ? Number(yarnCatalogData.minQuantity) : undefined,
              status: yarnCatalogData.status || 'active',
            };

            // Remove undefined fields
            Object.keys(rawData).forEach(key => {
              if (rawData[key] === undefined) {
                delete rawData[key];
              }
            });

            // Pre-check: Skip if we know the IDs don't exist (from pre-validation)
            const yarnTypeIdStr = String(yarnCatalogData.yarnType);
            const countSizeIdStr = String(yarnCatalogData.countSize);
            const blendIdStr = String(yarnCatalogData.blend);
            
            if (results.validation.missingYarnTypes.includes(yarnTypeIdStr)) {
              throw new Error(`Yarn type with ID ${yarnTypeIdStr} not found in database. Please ensure the yarn type exists before importing.`);
            }
            if (results.validation.missingCountSizes.includes(countSizeIdStr)) {
              throw new Error(`Count size with ID ${countSizeIdStr} not found in database. Please ensure the count size exists before importing.`);
            }
            if (results.validation.missingBlends.includes(blendIdStr)) {
              throw new Error(`Blend with ID ${blendIdStr} not found in database. Please ensure the blend exists before importing.`);
            }

            // Convert IDs to embedded objects
            const processedData = await convertIdsToEmbedded(rawData);

            if (hasId) {
              // Validate ObjectId format
              if (!/^[0-9a-fA-F]{24}$/.test(yarnCatalogData.id.trim())) {
                throw new Error('Invalid yarn catalog ID format');
              }

              const existingYarnCatalog = await YarnCatalog.findById(yarnCatalogData.id).lean();
              if (!existingYarnCatalog) {
                throw new Error(`Yarn catalog with ID ${yarnCatalogData.id} not found`);
              }
              
              // Check for yarnName conflicts (if provided)
              if (processedData.yarnName && processedData.yarnName !== existingYarnCatalog.yarnName) {
                if (await YarnCatalog.isYarnNameTaken(processedData.yarnName, yarnCatalogData.id)) {
                  throw new Error(`Yarn catalog name "${processedData.yarnName}" already taken`);
                }
              }
              
              await YarnCatalog.updateOne(
                { _id: yarnCatalogData.id },
                { $set: processedData }
              );
              results.updated++;
            } else {
              // Check for yarnName conflicts (if provided)
              if (processedData.yarnName && await YarnCatalog.isYarnNameTaken(processedData.yarnName)) {
                throw new Error(`Yarn catalog name "${processedData.yarnName}" already taken`);
              }
              
              await YarnCatalog.create(processedData);
              results.created++;
            }
          } catch (error) {
            results.failed++;
            const errorMessage = error.message || error.toString();
            const errorDetails = {
              index: globalIndex,
              yarnName: yarnCatalogData.yarnName || 'N/A',
              error: errorMessage,
              yarnType: yarnCatalogData.yarnType || 'N/A',
              countSize: yarnCatalogData.countSize || 'N/A',
              blend: yarnCatalogData.blend || 'N/A',
            };
            
            // Add stack trace in development mode for debugging
            if (process.env.NODE_ENV === 'development') {
              errorDetails.stack = error.stack;
            }
            
            results.errors.push(errorDetails);
            
            // Log first few errors for debugging
            if (results.errors.length <= 5) {
              console.error(`[Bulk Import Error ${results.errors.length}]:`, errorDetails);
            }
          }
        });
        
        await Promise.all(batchPromises);
        
        const batchEndTime = Date.now();
        console.log(`YarnCatalog batch ${Math.floor(i / batchSize) + 1} completed in ${batchEndTime - batchStartTime}ms`);
        
      } catch (error) {
        console.error(`Error processing yarnCatalog batch ${Math.floor(i / batchSize) + 1}:`, error);
        batch.forEach((yarnCatalogData, batchIndex) => {
          const globalIndex = i + batchIndex;
          results.failed++;
          results.errors.push({
            index: globalIndex,
            yarnName: yarnCatalogData.yarnName || 'N/A',
            error: `Batch processing error: ${error.message}`,
          });
        });
      }
    }
    
    const endTime = Date.now();
    results.processingTime = endTime - startTime;
    
    console.log(`Bulk import yarn catalogs completed in ${results.processingTime}ms: ${results.created} created, ${results.updated} updated, ${results.failed} failed`);
    
    // Log error summary if there are failures
    if (results.failed > 0) {
      console.error(`\n[Bulk Import] ${results.failed} records failed out of ${results.total} total`);
      
      // Log validation issues
      if (results.validation.missingYarnTypes.length > 0) {
        console.error(`\n[Validation Issue] ${results.validation.missingYarnTypes.length} yarn type IDs not found in database:`);
        console.error(`  Missing yarn type IDs:`, results.validation.missingYarnTypes.slice(0, 10));
        console.error(`  Suggestion: Please ensure these yarn types exist in the database before importing.`);
        console.error(`  You can check existing yarn types using: GET /v1/yarn-management/yarn-types`);
      }
      if (results.validation.missingCountSizes.length > 0) {
        console.error(`\n[Validation Issue] ${results.validation.missingCountSizes.length} count size IDs not found in database:`);
        console.error(`  Missing count size IDs:`, results.validation.missingCountSizes.slice(0, 10));
      }
      if (results.validation.missingBlends.length > 0) {
        console.error(`\n[Validation Issue] ${results.validation.missingBlends.length} blend IDs not found in database:`);
        console.error(`  Missing blend IDs:`, results.validation.missingBlends.slice(0, 10));
      }
      
      // Group errors by error message to identify common issues
      const errorGroups = {};
      results.errors.forEach(err => {
        const key = err.error || 'Unknown error';
        if (!errorGroups[key]) {
          errorGroups[key] = { count: 0, examples: [] };
        }
        errorGroups[key].count++;
        if (errorGroups[key].examples.length < 3) {
          errorGroups[key].examples.push({
            index: err.index,
            yarnName: err.yarnName
          });
        }
      });
      
      console.error('\n[Error Summary]:');
      Object.entries(errorGroups).forEach(([errorMsg, group]) => {
        console.error(`  "${errorMsg}": ${group.count} occurrences`);
        console.error(`    Examples:`, group.examples);
      });
    }
    
    return results;
    
  } catch (error) {
    const endTime = Date.now();
    results.processingTime = endTime - startTime;
    results.errors.push({
      index: -1,
      yarnName: 'N/A',
      error: `Bulk import failed: ${error.message}`,
    });
    throw error;
  }
};

