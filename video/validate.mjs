// 動画台本の検証。記事と同じ編集ルール（出典・「もしも」の扱い）を動画にも適用する。
export const getLines = (script) => [
  script.opening,
  ...script.scenes,
  script.closing,
]

export const validateScript = (script, topic, voices) => {
  const errors = []
  const sourceIds = new Set(topic.sources.map((s) => s.id))

  getLines(script).forEach((line, i) => {
    const at = `セリフ${i + 1}`
    if (!voices[line.speaker]) errors.push(`${at}: 未知の話者 ${line.speaker}`)
    if (!(line.duration > 0)) errors.push(`${at}: duration がない`)
    if (!line.speech) errors.push(`${at}: speech がない`)
    // VOICEVOX のテキスト読み込みは半角コンマと改行を区切りとして扱う
    if (/[,\n]/.test(line.speech ?? ""))
      errors.push(`${at}: speech に半角コンマ・改行は使えない`)
  })

  script.scenes.forEach((scene, i) => {
    const at = `場面${i + 1}`
    const ids = scene.sourceIds ?? []
    if (["fact", "rebuttal"].includes(scene.kind) && ids.length === 0)
      errors.push(`${at}: ${scene.kind} には出典が必要`)
    for (const id of ids)
      if (!sourceIds.has(id)) errors.push(`${at}: 記事にない出典 ${id}`)
    if (
      scene.kind === "hypothetical" &&
      script.scenes[i + 1]?.kind !== "rebuttal"
    )
      errors.push(`${at}: 「もしも」の直後には反論（rebuttal）が必要`)
  })
  return errors
}
