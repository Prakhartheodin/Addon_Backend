import dotenv from 'dotenv';
import path from 'path';

// Load environment variables FIRST
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// Set default NODE_ENV if not set (before importing config)
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'development';
}

import mongoose from 'mongoose';
import Sales from './src/models/sales.model.js';
import Store from './src/models/store.model.js';
import Product from './src/models/product.model.js';
import config from './src/config/config.js';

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

// Check sales data
const checkSalesData = async () => {
  try {
    console.log('\n📊 Checking Sales Data in Database...\n');
    
    // 1. Total sales count
    const totalSales = await Sales.countDocuments();
    console.log(`Total Sales Records: ${totalSales.toLocaleString()}`);
    
    if (totalSales === 0) {
      console.log('\n⚠️  No sales records found in the database.');
      return;
    }
    
    // 2. Date range
    const dateRange = await Sales.aggregate([
      {
        $group: {
          _id: null,
          minDate: { $min: '$date' },
          maxDate: { $max: '$date' }
        }
      }
    ]);
    
    if (dateRange.length > 0) {
      console.log(`\nDate Range:`);
      console.log(`  Earliest: ${new Date(dateRange[0].minDate).toLocaleDateString()}`);
      console.log(`  Latest: ${new Date(dateRange[0].maxDate).toLocaleDateString()}`);
    }
    
    // 3. Sales by city
    const salesByCity = await Sales.aggregate([
      {
        $lookup: {
          from: 'stores',
          localField: 'plant',
          foreignField: '_id',
          as: 'store'
        }
      },
      {
        $unwind: '$store'
      },
      {
        $group: {
          _id: '$store.city',
          count: { $sum: 1 },
          totalNSV: { $sum: '$nsv' },
          totalQuantity: { $sum: '$quantity' }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 20
      }
    ]);
    
    console.log(`\n📈 Sales by City (Top 20):`);
    salesByCity.forEach((item, index) => {
      console.log(`  ${index + 1}. ${item._id || 'Unknown'}: ${item.count.toLocaleString()} records, ₹${item.totalNSV.toLocaleString()} NSV, ${item.totalQuantity.toLocaleString()} units`);
    });
    
    // 4. Check Mumbai specifically
    const mumbaiStores = await Store.find({ city: { $regex: 'mumbai', $options: 'i' } }).select('_id storeId storeName city').lean();
    console.log(`\n🏪 Mumbai Stores: ${mumbaiStores.length}`);
    
    if (mumbaiStores.length > 0) {
      const mumbaiStoreIds = mumbaiStores.map(s => s._id);
      const mumbaiSales = await Sales.countDocuments({ plant: { $in: mumbaiStoreIds } });
      const mumbaiSalesData = await Sales.aggregate([
        { $match: { plant: { $in: mumbaiStoreIds } } },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            totalNSV: { $sum: '$nsv' },
            totalQuantity: { $sum: '$quantity' },
            minDate: { $min: '$date' },
            maxDate: { $max: '$date' }
          }
        }
      ]);
      
      console.log(`  Sales Records: ${mumbaiSales.toLocaleString()}`);
      if (mumbaiSalesData.length > 0) {
        console.log(`  Total NSV: ₹${mumbaiSalesData[0].totalNSV.toLocaleString()}`);
        console.log(`  Total Quantity: ${mumbaiSalesData[0].totalQuantity.toLocaleString()} units`);
        console.log(`  Date Range: ${new Date(mumbaiSalesData[0].minDate).toLocaleDateString()} to ${new Date(mumbaiSalesData[0].maxDate).toLocaleDateString()}`);
      }
      
      console.log(`\n  Store List:`);
      mumbaiStores.slice(0, 10).forEach(store => {
        console.log(`    - ${store.storeId}: ${store.storeName} (${store.city})`);
      });
      if (mumbaiStores.length > 10) {
        console.log(`    ... and ${mumbaiStores.length - 10} more stores`);
      }
    } else {
      console.log(`  ⚠️  No stores found with city matching "mumbai"`);
    }
    
    // 5. Sample sales records
    console.log(`\n📋 Sample Sales Records (First 5):`);
    const sampleSales = await Sales.find()
      .populate('plant', 'storeId storeName city')
      .populate('materialCode', 'name styleCode')
      .limit(5)
      .lean();
    
    sampleSales.forEach((sale, index) => {
      console.log(`\n  ${index + 1}. Record ID: ${sale._id}`);
      console.log(`     Date: ${new Date(sale.date).toLocaleDateString()}`);
      console.log(`     Store: ${sale.plant?.storeName || sale.plant?.storeId || 'N/A'} (${sale.plant?.city || 'N/A'})`);
      console.log(`     Product: ${sale.materialCode?.name || sale.materialCode?.styleCode || 'N/A'}`);
      console.log(`     Quantity: ${sale.quantity}, MRP: ₹${sale.mrp}, NSV: ₹${sale.nsv}`);
    });
    
    // 6. Sales statistics
    const stats = await Sales.aggregate([
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          totalNSV: { $sum: '$nsv' },
          totalGSV: { $sum: '$gsv' },
          totalDiscount: { $sum: '$discount' },
          avgNSV: { $avg: '$nsv' },
          avgQuantity: { $avg: '$quantity' }
        }
      }
    ]);
    
    if (stats.length > 0) {
      const s = stats[0];
      console.log(`\n📊 Overall Statistics:`);
      console.log(`  Total Records: ${s.totalRecords.toLocaleString()}`);
      console.log(`  Total Quantity: ${s.totalQuantity.toLocaleString()} units`);
      console.log(`  Total NSV: ₹${s.totalNSV.toLocaleString()}`);
      console.log(`  Total GSV: ₹${s.totalGSV.toLocaleString()}`);
      console.log(`  Total Discount: ₹${s.totalDiscount.toLocaleString()}`);
      console.log(`  Average NSV per record: ₹${s.avgNSV.toFixed(2)}`);
      console.log(`  Average Quantity per record: ${s.avgQuantity.toFixed(2)}`);
    }
    
    console.log('\n✅ Sales data check completed!\n');
    
  } catch (error) {
    console.error('❌ Error checking sales data:', error);
  }
};

// Main execution
const main = async () => {
  await connectDB();
  await checkSalesData();
  await mongoose.connection.close();
  console.log('Database connection closed.');
  process.exit(0);
};

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

