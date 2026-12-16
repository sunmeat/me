import { NewsImage } from "./NewsImage.jsx";
import { getTopicColor } from "./topic-color.js";
import { safeDateLabel } from "../../localization-guards.js";
import { useLanguage, translateString } from "../../i18n.jsx";

export function NewsCard({ article, topic, locale, label }) {
    const { language } = useLanguage();
    const date = safeDateLabel(article.publishedAt, locale);
    const color = getTopicColor(topic);

    return (
        <article className="news__card news__story">
            <NewsImage article={article} topic={topic} />
            <div className="news__story-body">
                <div className="news__card-top">
                    <span className="news__card-tag" style={{ color }}>{translateString(topic, language)}</span>
                    <time className="news__card-date" dateTime={article.publishedAt}>{date}</time>
                </div>
                <h3 className="news__card-title" translate="no">{article.title}</h3>
                <div className="news__story-credit">
                    <span translate="no">{article.source}</span>
                    {article.provider !== article.source && <small translate="no">{article.provider}</small>}
                </div>
                {article.excerpt && article.excerpt.split("\n\n").slice(0, 2).map((paragraph, index) => (
                    <p className="news__card-excerpt" key={index} translate="no">{paragraph}</p>
                ))}
                <a className="news__read" href={article.originalUrl} target="_blank" rel="noopener noreferrer">{label}</a>
            </div>
        </article>
    );
}
