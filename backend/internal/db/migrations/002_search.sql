-- Полнотекстовый поиск по каталогу на FTS5.
-- Русской морфологии в unicode61 нет, поэтому в запросе каждое слово ищется как префикс.
-- Букву ё в индексе заменяем на е, чтобы «ёлочка» находилась по «елочка»
CREATE VIRTUAL TABLE products_fts USING fts5(
    title,
    subtitle,
    description,
    tags,
    content = '',
    contentless_delete = 1,
    tokenize = 'unicode61 remove_diacritics 2'
);

CREATE TRIGGER products_ai AFTER INSERT ON products BEGIN
    INSERT INTO products_fts (rowid, title, subtitle, description, tags)
    VALUES (
        new.id,
        replace(replace(new.title, 'ё', 'е'), 'Ё', 'Е'),
        replace(replace(new.subtitle, 'ё', 'е'), 'Ё', 'Е'),
        replace(replace(new.description, 'ё', 'е'), 'Ё', 'Е'),
        replace(replace(new.tags, 'ё', 'е'), 'Ё', 'Е')
    );
END;

CREATE TRIGGER products_ad AFTER DELETE ON products BEGIN
    DELETE FROM products_fts WHERE rowid = old.id;
END;

CREATE TRIGGER products_au AFTER UPDATE OF title, subtitle, description, tags ON products BEGIN
    DELETE FROM products_fts WHERE rowid = old.id;
    INSERT INTO products_fts (rowid, title, subtitle, description, tags)
    VALUES (
        new.id,
        replace(replace(new.title, 'ё', 'е'), 'Ё', 'Е'),
        replace(replace(new.subtitle, 'ё', 'е'), 'Ё', 'Е'),
        replace(replace(new.description, 'ё', 'е'), 'Ё', 'Е'),
        replace(replace(new.tags, 'ё', 'е'), 'Ё', 'Е')
    );
END;
