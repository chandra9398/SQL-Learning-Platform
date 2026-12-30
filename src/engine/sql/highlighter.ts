export type SqlTokenType = 'kw' | 'com' | 'str' | 'num' | 'type' | 'fn' | 'op' | 'ident' | 'plain';

export interface SqlToken {
  type: SqlTokenType;
  value: string;
}

const KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'AS', 'ON',
  'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'NATURAL',
  'GROUP', 'BY', 'HAVING', 'ORDER', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'DISTINCT',
  'UNION', 'ALL', 'INTERSECT', 'EXCEPT', 'EXISTS', 'CASE', 'WHEN', 'THEN', 'ELSE',
  'END', 'WITH', 'RECURSIVE', 'OVER', 'PARTITION', 'ROWS', 'RANGE', 'BETWEEN',
  'UNBOUNDED', 'PRECEDING', 'FOLLOWING', 'CURRENT', 'ROW', 'LIKE', 'GLOB', 'CAST',
  'CREATE', 'TABLE', 'INDEX', 'VIEW', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES',
  'UNIQUE', 'CHECK', 'DEFAULT', 'CONSTRAINT', 'INSERT', 'INTO', 'VALUES', 'UPDATE',
  'SET', 'DELETE', 'BEGIN', 'TRANSACTION', 'COMMIT', 'ROLLBACK', 'SAVEPOINT',
  'EXPLAIN', 'QUERY', 'PLAN', 'PRAGMA', 'DROP', 'ALTER', 'ADD', 'COLUMN', 'TRUE',
  'FALSE', 'CONFLICT', 'DO', 'NOTHING', 'RETURNING', 'FILTER', 'WINDOW', 'USING',
]);

const TYPES = new Set([
  'INT', 'INTEGER', 'TEXT', 'REAL', 'NUMERIC', 'BLOB', 'VARCHAR', 'BOOLEAN',
  'DATE', 'DATETIME', 'DECIMAL', 'FLOAT', 'CHAR',
]);

const FUNCTIONS = new Set([
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE', 'IFNULL', 'NULLIF', 'ROUND',
  'LOWER', 'UPPER', 'LENGTH', 'SUBSTR', 'TRIM', 'STRFTIME', 'DATE', 'PRINTF',
  'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'NTILE', 'LAG', 'LEAD', 'FIRST_VALUE',
  'LAST_VALUE', 'GROUP_CONCAT', 'ABS', 'TOTAL', 'TYPEOF', 'IIF',
]);

export function tokenizeSqlLine(line: string): SqlToken[] {
  const tokens: SqlToken[] = [];
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    // Single-line comment
    if (ch === '-' && line[i + 1] === '-') {
      tokens.push({ type: 'com', value: line.slice(i) });
      break;
    }

    // String literal
    if (ch === "'") {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === "'" && line[j + 1] === "'") {
          j += 2;
          continue;
        }
        if (line[j] === "'") {
          j++;
          break;
        }
        j++;
      }
      tokens.push({ type: 'str', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Number literal
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z_]/.test(line[i - 1]))) {
      let j = i + 1;
      while (j < line.length && /[0-9.]/.test(line[j])) j++;
      tokens.push({ type: 'num', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Identifier / keyword / function / type
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      const upper = word.toUpperCase();
      const nextNonSpace = line.slice(j).trimStart()[0];

      if (FUNCTIONS.has(upper) && nextNonSpace === '(') {
        tokens.push({ type: 'fn', value: word });
      } else if (KEYWORDS.has(upper)) {
        tokens.push({ type: 'kw', value: word });
      } else if (TYPES.has(upper)) {
        tokens.push({ type: 'type', value: word });
      } else {
        tokens.push({ type: 'ident', value: word });
      }
      i = j;
      continue;
    }

    // Operators & punctuation
    if (/[=<>!+\-*/%,.;()|]/.test(ch)) {
      let j = i + 1;
      if ((ch === '<' || ch === '>' || ch === '!' || ch === '|') && /[=>|]/.test(line[j] ?? '')) {
        j++;
      }
      tokens.push({ type: 'op', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Whitespace / other
    let j = i + 1;
    while (j < line.length && /\s/.test(line[j])) j++;
    tokens.push({ type: 'plain', value: line.slice(i, j) });
    i = j;
  }

  return tokens;
}

export function tokenizeSql(sql: string): SqlToken[][] {
  return sql.split('\n').map(tokenizeSqlLine);
}
