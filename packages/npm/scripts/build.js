#!/usr/bin/env node

/**
 * Build script for A2A Bridge MCP Server
 * Prepares the package for distribution
 */

import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const packageRoot = path.resolve(__dirname, '..');
const distDir = path.join(packageRoot, 'dist');
const srcDir = path.join(packageRoot, 'src');

/**
 * Clean and create dist directory
 */
async function cleanDist() {
    console.log(chalk.blue('🧹 Cleaning dist directory...'));
    
    if (await fs.pathExists(distDir)) {
        await fs.remove(distDir);
    }
    
    await fs.ensureDir(distDir);
    console.log(chalk.green('✅ Dist directory ready'));
}

/**
 * Copy source files to dist
 */
async function copySourceFiles() {
    console.log(chalk.blue('📁 Copying source files...'));
    
    try {
        // Copy entire src directory structure to dist
        await fs.copy(srcDir, distDir, {
            filter: (src) => {
                // Only copy .js files and directories
                return src.endsWith('.js') || fs.lstatSync(src).isDirectory();
            }
        });
        
        // List copied files
        const copyDir = async (dir, prefix = '') => {
            const items = await fs.readdir(dir);
            for (const item of items) {
                const itemPath = path.join(dir, item);
                const stat = await fs.lstat(itemPath);
                if (stat.isDirectory()) {
                    console.log(chalk.gray(`  ${prefix}📁 ${item}/`));
                    await copyDir(itemPath, prefix + '  ');
                } else if (item.endsWith('.js')) {
                    console.log(chalk.gray(`  ${prefix}📄 ${item}`));
                }
            }
        };
        
        await copyDir(distDir);
        console.log(chalk.green('✅ Source files copied'));
    } catch (error) {
        console.error(chalk.red(`❌ Error copying source files: ${error.message}`));
        throw error;
    }
}

/**
 * Make CLI binaries executable
 */
async function makeBinariesExecutable() {
    console.log(chalk.blue('🔧 Making binaries executable...'));
    
    const binDir = path.join(packageRoot, 'bin');
    
    if (await fs.pathExists(binDir)) {
        const binFiles = await fs.readdir(binDir);
        
        for (const file of binFiles) {
            if (file.endsWith('.js')) {
                const binPath = path.join(binDir, file);
                
                // Make executable (chmod +x)
                await fs.chmod(binPath, '755');
                console.log(chalk.gray(`  Made executable: ${file}`));
            }
        }
        
        console.log(chalk.green('✅ Binaries are executable'));
    }
}

/**
 * Validate package.json
 */
async function validatePackageJson() {
    console.log(chalk.blue('📋 Validating package.json...'));
    
    const packageJsonPath = path.join(packageRoot, 'package.json');
    const packageJson = await fs.readJson(packageJsonPath);
    
    // Check required fields
    const requiredFields = ['name', 'version', 'description', 'main', 'bin'];
    const missingFields = requiredFields.filter(field => !packageJson[field]);
    
    if (missingFields.length > 0) {
        throw new Error(`Missing required fields in package.json: ${missingFields.join(', ')}`);
    }
    
    // Check bin files exist
    if (packageJson.bin) {
        for (const [name, binPath] of Object.entries(packageJson.bin)) {
            const fullBinPath = path.resolve(packageRoot, binPath);
            if (!await fs.pathExists(fullBinPath)) {
                throw new Error(`Binary file not found: ${binPath}`);
            }
        }
    }
    
    console.log(chalk.green('✅ Package.json is valid'));
}

/**
 * Create distribution info
 */
async function createDistInfo() {
    console.log(chalk.blue('📄 Creating distribution info...'));
    
    const buildInfo = {
        buildDate: new Date().toISOString(),
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        version: '1.0.0'
    };
    
    await fs.writeJson(path.join(distDir, 'build-info.json'), buildInfo, { spaces: 2 });
    console.log(chalk.green('✅ Distribution info created'));
}

/**
 * Verify the build
 */
async function verifyBuild() {
    console.log(chalk.blue('🔍 Verifying build...'));
    
    // Check that main entry point exists
    const mainEntry = path.join(distDir, 'index.js');
    if (!await fs.pathExists(mainEntry)) {
        throw new Error('Main entry point not found in dist');
    }
    
    // Check file sizes
    const stats = await fs.stat(mainEntry);
    if (stats.size === 0) {
        throw new Error('Main entry point is empty');
    }
    
    console.log(chalk.green('✅ Build verification passed'));
}

/**
 * Main build function
 */
async function build() {
    console.log(chalk.bold.blue('🏗️  Building A2A Bridge MCP Server\n'));
    
    try {
        await cleanDist();
        await copySourceFiles();
        await makeBinariesExecutable();
        await validatePackageJson();
        await createDistInfo();
        await verifyBuild();
        
        console.log(chalk.bold.green('\n✅ Build completed successfully!'));
        console.log(chalk.gray(`Distribution ready in: ${distDir}`));
        
    } catch (error) {
        console.error(chalk.bold.red('\n❌ Build failed:'), error.message);
        process.exit(1);
    }
}

// Run build if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
    build();
}

export { build };