import { analyzeItemImage } from '../services/imageAnalysisService.js';

export async function runImageDetective(context) {
  const start = Date.now();
  const { subjectItem, imageBase64, mimeType } = context;

  const analysis = await analyzeItemImage({
    imagePath: subjectItem.imageUrl,
    imageBase64,
    mimeType,
    hintTitle: subjectItem.itemName,
    categoryHint: subjectItem.category,
    colourHint: subjectItem.colour,
  });

  return {
    agentName: 'Image Detective',
    mode: analysis.analysisMode,
    executionTimeMs: Date.now() - start,
    output: analysis,
    inputSummary: `Item: ${subjectItem.itemName} (${subjectItem.category})`,
    outputSummary: `${analysis.analysisMode}: ${analysis.summary}`,
  };
}
