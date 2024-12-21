import fs from 'node:fs/promises';
import path from 'node:path';

// Function to parse the file content and generate the objects
async function generateObjectsFromFile(filePath: string) {
  try {
    const fileContent = await fs.readFile(filePath, 'utf-8');

    // Split the file content into individual item descriptions
    const itemDescriptions = fileContent.split(/\n\r?\n/).filter(Boolean);

    // Process each item description
    const generatedObjects = itemDescriptions.map((description) => {
      const state = 'Show'; // Assuming the state is always 'Show'
      const classMatch = description.match(/Item Class: (.+)/);
      const rarityMatch = description.match(/Rarity: (.+)/);
      const baseTypeMatch = description.match(/Rarity: .+\r?\n([^\r\n]+)/);
      const fontSize = 'E'; // Assuming the fontSize is always 'E'
      const text = 'rgba(0, 0, 0, 255)'; // Assuming the text color is always 'rgba(0, 0, 0, 255)'
      const background = 'rgba(249, 181, 25, 255)'; // Assuming the background color is always 'rgba(249, 181, 25, 255)'
      const border = 'rgba(0, 0, 0, 255)'; // Assuming the border color is always 'rgba(0, 0, 0, 255)'

      const classArray = classMatch ? [classMatch[1]] : [];
      const rarityArray = rarityMatch ? [rarityMatch[1]] : [];
      const baseType = baseTypeMatch ? [baseTypeMatch[1]] : [];

      // Debugging statements
      console.log('Description:', description);
      console.log('Class Match:', classMatch);
      console.log('Rarity Match:', rarityMatch);
      console.log('Base Type Match:', baseTypeMatch);

      // Generate the object
      return {
        state,
        class: classArray,
        rarityItem: rarityArray,
        type: baseType,
        fontSize,
        text,
        background,
        border,
      };
    });

    console.log('Generated Objects:', generatedObjects);

    return generatedObjects;
  } catch (error) {
    console.error('Error reading file:', error);
    throw error;
  }
}

// Example usage
const filePath = path.join(__dirname, 'items.txt');
generateObjectsFromFile(filePath).catch(console.error);
