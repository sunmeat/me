export function getTopicColor(topic) {
    const hash = topic.split("").reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
    const colors = ["#3ddc84", "#f3b73b", "#58a6ff", "#ff7b72", "#d2a8ff", "#79c0ff", "#56d364", "#ffa657", "#7ee787", "#a5d6ff"];
    return colors[hash % colors.length];
}
