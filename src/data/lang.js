// Two languages: English at /, Albanian at /sq/.
import { site as en } from './site.js';
import { site as sq } from './site.sq.js';
export const siteFor = (lang) => (lang === 'sq' ? sq : en);
export const path = (lang, p) => (lang === 'sq' ? `/sq${p}` : p);
export const ui = {
  en: {
    other: 'Shqip',
    home: { back: 'back to the beginning', sections: 'Sections', portfolio: 'Portfolio', more: (n) => `See the portfolio: ${n} website designs`, made: 'Benard made this.', top: 'Back to the top' },
    portfolio: { title: 'Portfolio', home: 'home', back: 'Back to the main page' },
    concept: { title: (trade, name) => `${trade}, concept design by ${name}`, portfolio: 'Portfolio', what: 'Concept design', by: (name) => ` for a fictional company, by ${name}`, next: 'Next' },
    chess: {
      title: 'Mate in one', description: 'White to move and mate in one, set on a marble board in 3D: 1. Ra8#.', board: 'A marble chessboard. White rook moves from a1 to a8: checkmate.',
      loading: 'Setting the board', turn: 'White to move', heading: 'Mate in one.',
      text: 'The rook runs up the open a-file: <strong>1.&nbsp;Ra8#</strong>. The king cannot take it, because the knight on c7 guards a8, and the bishop cannot either, because the rook on b1 pins it to the king.',
      mate: 'Checkmate.', replay: 'Replay the move', hint: 'Drag to turn the board.', nojs: 'This page shows the position in 3D and needs JavaScript. White plays 1. Ra8#.',
    },
  },
  sq: {
    other: 'English',
    home: { back: 'kthehu në fillim', sections: 'Pjesët', portfolio: 'Portfolio', more: (n) => `Shihni portfolio-n: ${n} website`, made: 'Punuar nga Benardi.', top: 'Kthehu lart' },
    portfolio: { title: 'Portfolio', home: 'faqja kryesore', back: 'Kthehu te faqja kryesore' },
    concept: { title: (trade, name) => `${trade}, website koncept nga ${name}`, portfolio: 'Portfolio', what: 'Website koncept', by: (name) => ` për një kompani të trilluar, nga ${name}`, next: 'Tjetri' },
    chess: {
      title: 'Mat me një lëvizje', description: 'I bardhi luan dhe jep mat me një lëvizje, në një fushë mermeri 3D: 1. Ra8#.', board: 'Një fushë shahu prej mermeri. Torra e bardhë lëviz nga a1 në a8: shah mat.',
      loading: 'Po vendosen figurat', turn: 'Luan i bardhi', heading: 'Mat me një lëvizje.',
      text: 'Torra ngjitet në kolonën e hapur a: <strong>1.&nbsp;Ra8#</strong>. Mbreti nuk e merr dot, sepse kali në c7 mbron a8, dhe as oficeri nuk e merr dot, sepse torra në b1 e mban të gozhduar para mbretit.',
      mate: 'Shah mat.', replay: 'Shihe sërish lëvizjen', hint: 'Tërhiqeni për ta rrotulluar fushën.', nojs: 'Kjo faqe e tregon pozicionin në 3D dhe kërkon JavaScript. I bardhi luan 1. Ra8#.',
    },
  },
};
