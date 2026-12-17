/**
 * 批量下载洛克王国宠物图标脚本
 * 下载所有缺失的宠物图标到本地
 * 使用方法: node scripts/download-roco-icons.js
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

// 图标保存目录
const ICONS_DIR = path.join(__dirname, '..', 'public', 'roco-icons', 'pets');
const TALENTS_DIR = path.join(__dirname, '..', 'public', 'roco-icons', 'talents');

// 确保目录存在
for (const dir of [ICONS_DIR, TALENTS_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`创建目录: ${dir}`);
  }
}

// 从 rocoPets.ts 文件中提取宠物ID和imageId
function extractPets() {
  const rocoPetsPath = path.join(__dirname, '..', 'src', 'data', 'rocoPets.ts');
  const content = fs.readFileSync(rocoPetsPath, 'utf-8');
  // 仅解析宠物列表区段，避免误把血脉（talentData）中的 id/name 当成宠物
  const start = content.indexOf('export const pets');
  const end = content.indexOf('export const exclusiveGroups');
  if (start === -1 || end === -1) {
    console.error('无法从 rocoPets.ts 中定位宠物数据区段');
    return [];
  }
  const section = content.slice(start, end);
  
  // 匹配宠物定义行，包括 id 和可选的 imageId
  // 使用更严格的正则，确保匹配的是宠物对象（必须包含 name 属性）
  const petMatches = section.match(/\{\s*id:\s*(\d+),\s*name:[^}]*\}/g);
  if (!petMatches) {
    console.error('无法从 rocoPets.ts 中提取宠物数据');
    return [];
  }
  
  const pets = [];
  petMatches.forEach(match => {
    const idMatch = match.match(/id:\s*(\d+)/);
    const imageIdMatch = match.match(/imageId:\s*(\d+)/);
    
    if (idMatch) {
      const id = parseInt(idMatch[1]);
      const imageId = imageIdMatch ? parseInt(imageIdMatch[1]) : null;
      pets.push({ id, imageId });
    }
  });
  
  // 去重（基于id）
  const seen = new Set();
  return pets.filter(pet => {
    if (seen.has(pet.id)) return false;
    seen.add(pet.id);
    return true;
  });
}

// 提取宠物图标对应的本地文件名（与页面降级路径 /roco-icons/pets/${imageId}.png 一致）
function getPetIconKey(pet) {
  return pet.imageId || pet.id;
}

// 从 rocoPets.ts 中提取血脉（天赋）ID
function extractTalents() {
  const rocoPetsPath = path.join(__dirname, '..', 'src', 'data', 'rocoPets.ts');
  const content = fs.readFileSync(rocoPetsPath, 'utf-8');
  const start = content.indexOf('export const talentData');
  const end = content.indexOf('export function getPetById');
  if (start === -1 || end === -1) {
    console.error('无法从 rocoPets.ts 中提取血脉数据');
    return [];
  }
  const section = content.slice(start, end);
  const ids = [...section.matchAll(/\{\s*id:\s*(\d+),/g)].map(m => parseInt(m[1]));
  return [...new Set(ids)];
}

// 获取已存在的图标文件名（不含扩展名）
function getExistingIcons(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(file => file.endsWith('.png'))
    .map(file => parseInt(file.replace('.png', '')));
}

// 下载函数
function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, {
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    }, (response) => {
      // 处理重定向
      if (response.statusCode === 301 || response.statusCode === 302) {
        const redirectUrl = response.headers.location;
        // 验证重定向 URL 协议安全性，只允许 HTTP 或 HTTPS
        if (!redirectUrl || !(redirectUrl.startsWith('http://') || redirectUrl.startsWith('https://'))) {
          reject(new Error(`不安全的重定向 URL: ${redirectUrl || '空'}`));
          return;
        }
        console.log(`  重定向到: ${redirectUrl}`);
        downloadImage(redirectUrl, filepath)
          .then(resolve)
          .catch(reject);
        return;
      }
      
      if (response.statusCode !== 200) {
        reject(new Error(`HTTP ${response.statusCode}`));
        return;
      }
      
      const fileStream = fs.createWriteStream(filepath);
      response.pipe(fileStream);
      
      fileStream.on('finish', () => {
        fileStream.close();
        resolve();
      });
      
      fileStream.on('error', (err) => {
        // 删除临时文件，并记录删除失败的错误
        fs.unlink(filepath, (unlinkErr) => {
          if (unlinkErr) {
            console.error(`删除临时文件失败: ${filepath}`, unlinkErr.message);
          }
        });
        reject(err);
      });
    });
    
    request.on('error', (err) => {
      reject(err);
    });
    
    request.on('timeout', () => {
      request.destroy();
      reject(new Error('请求超时'));
    });
  });
}

// 主函数
async function main() {
  console.log('正在提取宠物数据...');
  const pets = extractPets();
  console.log(`共找到 ${pets.length} 个宠物`);
  
  const existingIcons = getExistingIcons(ICONS_DIR);
  console.log(`已存在 ${existingIcons.length} 个图标`);
  
  // 找出缺失的图标
  const missingPets = pets.filter(pet => !existingIcons.includes(getPetIconKey(pet)));
  console.log(`需要下载 ${missingPets.length} 个图标`);
  
  let successCount = 0;
  let failCount = 0;
  
  if (missingPets.length > 0) {
  for (let i = 0; i < missingPets.length; i++) {
    const pet = missingPets[i];
    // 优先使用 imageId，如果没有则使用 id
    const imageId = getPetIconKey(pet);
    const formattedId = String(imageId).padStart(3, '0');
    const url = `https://res.17roco.qq.com/res/combat/icons/${formattedId}-.png`;
    const filepath = path.join(ICONS_DIR, `${imageId}.png`);
    
    console.log(`[${i + 1}/${missingPets.length}] 下载宠物 ${pet.id}${pet.imageId ? ` (imageId: ${pet.imageId})` : ''}...`);
    
    try {
      await downloadImage(url, filepath);
      console.log(`  ✓ 成功`);
      successCount++;
      
      // 添加延迟，避免请求过快
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      console.log(`  ✗ 失败: ${error.message}`);
      failCount++;
    }
  }
  } else {
    console.log('所有宠物图标已存在，无需下载');
  }

  // 下载缺失的血脉（天赋）图标
  const talents = extractTalents();
  const existingTalents = getExistingIcons(TALENTS_DIR);
  const missingTalents = talents.filter(id => !existingTalents.includes(id));
  console.log(`\n血脉图标: 共 ${talents.length} 个，已存在 ${existingTalents.length} 个，需要下载 ${missingTalents.length} 个`);

  let talentSuccess = 0;
  let talentFail = 0;
  for (let i = 0; i < missingTalents.length; i++) {
    const talentId = missingTalents[i];
    const url = `https://res.17roco.qq.com/res/talent/${talentId}_small.png`;
    const filepath = path.join(TALENTS_DIR, `${talentId}.png`);

    console.log(`[${i + 1}/${missingTalents.length}] 下载血脉 ${talentId}...`);
    try {
      await downloadImage(url, filepath);
      console.log(`  ✓ 成功`);
      talentSuccess++;
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      console.log(`  ✗ 失败: ${error.message}`);
      talentFail++;
    }
  }
  
  console.log('\n========================');
  console.log(`宠物图标下载完成: ${successCount} 成功, ${failCount} 失败`);
  console.log(`血脉图标下载完成: ${talentSuccess} 成功, ${talentFail} 失败`);
  console.log(`宠物图标总计: ${existingIcons.length + successCount} / ${pets.length}`);
  console.log(`血脉图标总计: ${existingTalents.length + talentSuccess} / ${talents.length}`);
  console.log('========================');
  
  if (failCount + talentFail > 0) {
    console.log('\n提示: 下载失败的宠物可能是测试宠物或使用了特殊的图片ID');
    console.log('这些宠物在网络加载失败时会显示默认占位图');
  }
}

main().catch(console.error);
