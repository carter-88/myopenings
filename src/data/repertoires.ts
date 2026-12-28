import { Repertoire } from '../types';
import kingsIndianColovicPgn from './kings_indian_colovic.pgn?raw';
import gunsbergPgn from './gunsberg.pgn?raw';
import antiEnglishPgn from './anti_english.pgn?raw';
import vsFrenchPgn from './vs_french.pgn?raw';
import vsCaroKannPgn from './vs_caro_kann.pgn?raw';

/**
 * Starter repertoires (cleared per user request).
 */
export const STARTER_REPERTOIRES: Repertoire[] = [];

/**
 * Custom repertoires built from your screenshots and PGNs.
 */
export const CUSTOM_REPERTOIRES: Repertoire[] = [
  {
    id: 'had-open-sicilian-black',
    name: 'Open Sicilian & 4.Qxd4',
    side: 'black',
    group: 'Hyperaccelerated Dragon',
    description: 'Hyperaccelerated Dragon (1.e4 c5 2.Nf3 g6) vs 6.Be3 lines & 4.Qxd4.',
    createdAt: 1735329600001,
    pgn: `[Event "1. vs 6.Be3 & 7.f3?! (Yugoslav)"]
1. e4 c5 2. Nf3 g6 3. d4 cxd4 4. Nxd4 Nc6 {We choose this move because after 5.c4 we aim for the Maroczy Variation with Nc6, Nf6.} 5. Nc3 Bg7 6. Be3 (6. Nxc6 bxc6! {Black is super happy about bringing one more pawn to the center, stopping Nd5 and opening the b-file.} 7. Be3 d6 8. Qd2 Rb8 9. O-O-O Qa5 10. f4 Rxb2! 11. Kxb2 Qb4+ 12. Kc1 Bxc3) 6... Nf6 7. f3 {Imprecise because compared to the normal Dragon we will be one tempo up. We will do d7-d5 in one go (not d7-d6-d5).} (7. Qd2 O-O 8. O-O-O Ng4! 9. Nxc6 bxc6 10. Bd4 Bh6 11. Be3 Nxe3 12. fxe3 Rb8) 7... O-O 8. Qd2 (8. g4 Qb6! {Threatens Nxg4 or Nxe4 and Qxb2.} 9. Na4 Qa5+ 10. Nc3 Nxd4 11. Bxd4 e5 12. Bf2 d5 13. exd5 e4 14. Be2 Nxd5) (8. Nxc6 bxc6 9. e5 Ne8 10. f4 d6 11. Bc4 Qa5 12. exd6 Nxd6) (8. Bc4 Qb6! 9. Bb3 (9. Ncb5 a6 10. Nf5 Qd8 11. Nxg7 axb5 {and White loses material.}) (9. Nf5 Qxb2) 9... Nxe4! 10. Nd5 Qa5+ 11. c3 Nc5 12. Nxc6 dxc6 13. Nxe7+ Kh8 14. Nxc8 Raxc8 {and Black has a really nice position.}) 8... d5! {Up one tempo compared to the normal Dragon!} 9. Nxc6 (9. exd5 Nxd5) 9... bxc6 10. e5 (10. O-O-O Qa5 {Starting a strong attack. The d5 pawn is poisoned.}) 10... Nd7 11. f4 e6 {and Black's pawn mass is starting to roll forward.} *

[Event "2. vs 6.Be3 & 7.Bc4 (Qa5)"]
1. e4 c5 2. Nf3 g6 3. d4 cxd4 4. Nxd4 Nc6 {We choose this move because after 5.c4 we aim for the Maroczy Variation with Nc6, Nf6.} 5. Nc3 Bg7 6. Be3 Nf6 7. Bc4 (7. Be2 {Normal, Black shouldn't have any problems.} O-O 8. O-O d6 9. Qd2 Bd7 10. f3 Nxd4 {In these positions Black usually swaps the knights and then goes for queenside expansion with b7-b5.} 11. Bxd4 a6 12. Rad1 b5) 7... Qa5 8. O-O {The only move.} (8. Qd2 Nxe4! 9. Nxc6 (9. Nxe4 Qxd2+) 9... Qxc3! 10. bxc3 Nxd2 11. Kxd2 dxc6) (8. Nb3 Qb4 9. Bd3 Nxe4! 10. Bxe4 Bxc3+ 11. bxc3 Qxe4) (8. f3 Qb4 9. Bb3 (9. Nxc6 bxc6 10. Bb3 O-O) 9... Nxe4! 10. Nxc6 (10. fxe4 Bxd4) 10... Bxc3+ 11. bxc3 Qxc3+ 12. Ke2 dxc6 13. Bd4 e5!! {Very important move!}) 8... O-O 9. Bb3 (9. h3 d6 {The same.}) (9. f3 {The drawback of this move is that the pawn ceases to defend the e3 bishop.} Qc5 {We're trying to exploit that.} 10. Bb3 (10. Qd3 Ne5!) (10. Nxc6 Qxe3+ 11. Kh1 dxc6) 10... Ng4! 11. fxg4 Bxd4 12. Bxd4 Nxd4 13. Kh1 Qe5 14. Nd5 Nxb3 15. axb3 b5! {Important move to develop the bishop and then capture the dangerous knight on d5.}) 9... d6 10. h3 Bd7 11. Re1 Rac8 {With a normal position.} 12. Nd5 Rfe8 {No hurry!} 13. Nxf6+ Bxf6 *

[Event "3. vs 7.Nxc6 bxc6 8.e5 Ng8!"]
1. e4 c5 2. Nf3 g6 3. d4 cxd4 4. Nxd4 Nc6 5. Nc3 Bg7 6. Be3 Nf6 7. Nxc6 bxc6 8. e5 Ng8! {The knight will quickly come back to play via h6. The main idea is opening the g7 bishop with d7-d6. Avoid 8...Nh5? 9.g4!+-} 9. f4 (9. Bd4 {Threatening e5-e6. Avoid 9...Nh6? due to 10.e6!} Qa5 10. f4 (10. e6 Nf6 11. exf7+ Kxf7) 10... f6 11. Qe2 (11. Qd2 fxe5 12. fxe5 c5 13. Bf2 Bxe5) 11... fxe5 12. Bxe5 (12. fxe5 Nh6) 12... Nf6 13. O-O-O O-O) 9... Nh6 10. g4 {is a tricky attempt to lock the h6 knight.} (10. Qd2 O-O 11. O-O-O d6! {Freeing the bishop. The d6 pawn is poisoned.} 12. exd6 exd6 13. Qxd6 Qxd6 14. Rxd6 Nf5 15. Rd3 Ba6) 10... d5 11. h3 (11. g5 Nf5!) 11... f6! {Important!} 12. exf6 Bxf6 13. Qd2 (13. g5 Nf5! 14. gxf6 (14. Bf2 Bg7) 14... Nxe3 15. Qd2 d4 16. Ne4 exf6) 13... Bh4+ 14. Bf2 Bxf2+ 15. Qxf2 Qb6! *

[Event "4. vs 4.Qxd4 Nf6 5.e5 Nc6"]
1. e4 c5 2. Nf3 g6 3. d4 cxd4 4. Qxd4 Nf6 5. e5 Nc6 6. Qa4 (6. Qc4 d5 7. exd6 Qxd6 {and Black is fine.}) (6. Qd1 Nxe5 7. Nxe5 Qa5+) (6. Qh4 Nxe5 7. Nxe5 Qa5+) (6. Qd2 Ng4 7. Qc3 Bg7) (6. Qf4 Nd5 7. Qe4 {transposes to the main line.}) 6... Nd5 7. Qe4 (7. Qb3 Nb6 {Black's idea is Bg7 and d6.}) 7... Ndb4 {A trap! We deliberately choose this move in order to pose White some practical problems.} 8. Bb5 {The best move.} (8. Bc4 d5!) (8. c3 d5! 9. Qe2 (9. exd6 Bf5) 9... Na6) (8. a3 d5! 9. Qe2 Na6) 8... a6 {Avoid 8...d5?? 9.Qxb4!+-} 9. Bxc6 (9. Ba4 {The critical line.} b5 10. Bb3 d5 11. exd6 Qxd6 12. Bf4 (12. O-O Bg7 13. Nc3 Bf5 14. Qe2 Na5) 12... f5 13. Qe3 Nd5! 14. Bxd5 Qxd5 15. Nc3 Qe6 16. O-O-O Qxe3+ 17. Bxe3 Be6) 9... Nxc6 10. Nc3 Bg7 11. Bf4 O-O 12. O-O-O d6 {Important move! Opens up both bishops.} 13. exd6 exd6 {With great compensation.} *

[Event "5. vs 4.Qxd4 Nf6 5.Bb5"]
1. e4 c5 2. Nf3 g6 3. d4 cxd4 4. Qxd4 Nf6 5. Bb5 a6 6. e5 (6. Ba4 b5 7. Bb3 Nc6 8. Qd3 Bg7 9. O-O (9. e5 Ng4) 9... O-O 10. Nc3 d6) 6... axb5 7. exf6 Nc6 8. Qh4 (8. fxe7 Qxe7+ 9. Qe3 Qxe3+ 10. Bxe3 Bg7) 8... Ra4! 9. Qg5 (9. fxe7 Bxe7 10. Qh6 Re4+ 11. Kf1 b4) 9... Re4+ 10. Be3 Nb4 11. Na3 (11. Nc3 Nxc2+ 12. Kd2 Rxe3 13. fxe3 exf6 14. Qxb5 Nxa1 15. Rxa1 b6) 11... d5 *`,
  },
  {
    id: 'had-maroczy-bind-black',
    name: 'Maroczy Bind (5.c4)',
    side: 'black',
    group: 'Hyperaccelerated Dragon',
    description: 'Hyperaccelerated Dragon Maroczy Bind: 7.f3 (11.Be2 & 11.Rc1) and 7.Be2 (10...a5).',
    createdAt: 1735329600002,
    pgn: `[Event "1. Maroczy 7.f3 & 11.Be2?!"]
1. e4 c5 2. Nf3 g6 3. d4 cxd4 4. Nxd4 Nc6 {Our move order.} 5. c4 Nf6 6. Nc3 d6 {Our Maroczy.} 7. f3 (7. Be3 Ng4 8. Bg5 Qb6!) 7... Nxd4 8. Qxd4 Bg7 9. Be3 O-O 10. Qd2 Be6 {Contrary to Be2-first lines we start with Be6.} 11. Be2 Rc8! 12. b3 (12. Nd5 Nxd5 {Keeping our bishop pair.} 13. cxd5 (13. exd5 Bd7 14. O-O e6 15. dxe6 Bxe6 16. Rac1 d5! {Getting rid of the backward pawn.}) 13... Bd7 14. O-O e6 15. dxe6 (15. Bxa7 exd5 16. exd5 (16. Qxd5 Rc2!) 16... b6 17. Qb4 Rc2) 15... Bxe6 16. Rfd1 Re8 17. Bd4 Bxd4+ 18. Qxd4 Qg5) 12... d5!! 13. e5 (13. cxd5 Nxd5) (13. exd5 Nxd5 14. Bd4 Nf4! 15. Bxg7 Nxg2+ 16. Kd1 Kxg7) (13. O-O-O dxc4 14. Qxd8 Rfxd8 15. Rxd8+ Rxd8 16. bxc4 Ng4!) 13... Nh5 14. cxd5 (14. f4 dxc4 15. g4 (15. bxc4 Bh6) 15... Qxd2+ 16. Bxd2 Nxf4! 17. Bxf4 cxb3 18. Ne4 b2 19. Rb1 Bd5 20. Bf3 Bxe4 21. Bxe4 Rc4) (14. g4 Bxe5!!) 14... Bxe5! 15. Rc1 Bxd5! 16. O-O Be6 *

[Event "2. Maroczy 7.f3 & 11.Rc1"]
1. e4 c5 2. Nf3 g6 3. d4 cxd4 4. Nxd4 Nc6 5. c4 Nf6 6. Nc3 d6 7. f3 Nxd4 8. Qxd4 Bg7 9. Be3 O-O 10. Qd2 Be6 {Contrary to Be2-first lines we start with Be6.} 11. Rc1 Qa5 {Contrary to Be2-first lines we go for a quick development.} 12. b3 (12. Nd5 Qxa2 13. Nxe7+ Kh8 14. Be2 (14. Bd4 Rfe8 15. Nd5 Bxd5 16. cxd5 Rac8 17. Be2 Rxc1+ 18. Qxc1 Nh5 19. Bxg7+ Kxg7 20. Kf2 Qb3 21. Rd1 f5!) 14... Ng8! 15. Nd5 (15. Nxg8 Kxg8 16. Bd4 Bxd4 17. Qxd4 Qa5+ 18. Kf2 Qe5 19. Rcd1 Rfc8) 15... Bxd5 16. cxd5 Qxb2 17. Qxb2 Bxb2 18. Rc7 a5 19. Rxb7 Be5 20. Kd2 a4 21. Bc4 a3 22. Ba2 f5 23. exf5 gxf5 24. Kd3 f4 25. Bd2 Nf6 26. Re1 Rfb8) 12... Rfc8 {The right rook on c8!} 13. Be2 a6 14. Na4! {Best move.} (14. O-O b5! 15. cxb5 axb5 16. Nxb5 (16. Bxb5 Rxc3) 16... Qxd2 17. Bxd2 Rxa2 18. Rxc8+ Bxc8 19. Rd1 Be6 20. Nc3 Rb2) 14... Qxd2+ 15. Kxd2 Nd7 {Idea: f7-f5 to either get rid of the e4 pawn or create a target on e4 for kingside counterplay.} 16. g4 (16. Nc3 f5 17. Nd5 Bxd5 18. cxd5 fxe4 19. fxe4 Nc5 20. Bf3 h5 21. h3 a5 22. Ke2 a4 23. b4 Nb3!) 16... f5 17. exf5 (17. gxf5 gxf5 18. Nc3 (18. Rhg1 Kh8 19. Bd3 f4! 20. Bxf4 Rf8 21. Ke3 Rxf4! 22. Kxf4 Bd4 23. Rg5 Rf8+ 24. Rf5 Rg8 25. Rd5 Rf8+ 26. Rf5 Rg8) 18... fxe4 19. fxe4 Nf6 20. Rhg1 Kh8 21. Bf3 Rf8 22. Ke2 Nd7 23. Nd5 Ne5 24. Bd4 Bxd5 25. cxd5 Rf4) 17... gxf5 18. h3 Rf8 19. f4 Rad8 20. Nc3 (20. g5 h6 {Let's trade some pawns.} 21. h4 d5 22. cxd5 Bxd5 23. Rhd1 Bc6 24. Ke1 hxg5 25. hxg5 e5! 26. Nc5 exf4 27. Nxd7 Rxd7 28. Rxd7 Bxd7 29. Bxf4 Re8 30. Kd2 Re4 31. Rc7 Rxf4 32. Rxd7 Rd4+ 33. Rxd4 Bxd4) 20... d5! 21. cxd5 (21. Nxd5 Nf6) 21... Bxd5! 22. Nxd5 Nf6 23. Bb6 (23. Bc4 Nxd5 24. Ke2 b5 25. Bxd5+ Rxd5) (23. g5 Nxd5) 23... Rxd5+ 24. Ke3 Rd6 25. Bc7 Nd5+ 26. Kf3 Rd7 27. Bc4 b5 28. Bxd5+ Rxd5 29. Rhe1 Rd3+ 30. Re3 fxg4+ 31. hxg4 Rxe3+ 32. Kxe3 Rc8 33. Kd3 e6 *

[Event "3. Maroczy 7.Be2 (10...a5)"]
1. e4 c5 2. Nf3 g6 3. d4 cxd4 4. Nxd4 Nc6 5. c4 Nf6 6. Nc3 d6 7. Be2 Nxd4 8. Qxd4 Bg7 9. Be3 O-O 10. Qd2 a5 {Black's idea: 1. Get more space on the queenside. 2. Have Qa5 protected by Ra8 against Nd5 threats. 3. Separate c4 from other pawns.} 11. O-O (11. b3 Nxe4!) 11... a4 12. f3 Qa5 13. Rac1 Be6 14. Nd5 {Typical idea for White.} (14. Rc2 Rfc8 15. Rfc1 Nd7 {Avoid 15...Bxc4? 16.Nxa4!} 16. Nd5 Qxd2 17. Bxd2 (17. Nxe7+ Kf8!) 17... Bd4+ 18. Kh1 Kf8 19. g3 h5 20. Kg2 f6 21. Rd1 Kf7) (14. Rfd1 Rfc8 15. b3 axb3 16. axb3 Nd7) 14... Qxd2! 15. Nxe7+ (15. Bxd2 Nxd5 16. cxd5 Bd4+ 17. Kh1 Bd7 18. Rc7 Rfd8 19. Rxb7 Rab8 20. Rxb8 Rxb8 21. Rb1 Rxb2 22. Rxb2 Bxb2 23. Kg1 f5 24. exf5 Bxf5 25. Kf2 Kf7) 15... Kh8 16. Bxd2 Rfe8 17. Nd5 Nxd5 18. cxd5 Bxd5 19. Bb5 Re5! 20. Bf4 (20. Rc7 Bxa2 21. Rxb7 Bb3 22. Be3 d5) (20. Bxa4 Bxa2 21. b3 Rc5 22. Be3 b5! 23. Bxc5 bxa4 24. Rf2 Bxb3 25. Bxd6 Bd4) (20. exd5 Rxd5 21. Bxa4 Rxd2) 20... Bxa2! 21. Bxe5 Bxe5 22. Rc2 (22. Rf2 Bd4) 22... Ra5! 23. Bd3 b5! *`,
  },
  {
    id: 'had-anti-sicilians-black',
    name: 'Anti-Sicilians (Alapin, Closed, Grand Prix)',
    side: 'black',
    group: 'Hyperaccelerated Dragon',
    description: 'Alapin (2.c3 / 3.c3), Closed Sicilian (2.Nc3), and Grand Prix Attack (3.f4).',
    createdAt: 1735329600003,
    pgn: `[Event "1. Alapin 3.c3 d5 4.e5"]
1. e4 c5 2. Nf3 g6 3. c3 d5 4. e5 Nc6 {Getting ready to put pressure on the d4 pawn immediately.} 5. d4 cxd4 6. cxd4 Bg4 7. Bb5 {Ambitious.} (7. Be2 {Less ambitious and a slight inaccuracy.} Bxf3 {Getting rid of the knight, taking the opportunity that White can't recapture Nxf3.} 8. Bxf3 e6 9. O-O Nge7 10. Nc3 Nf5 11. Be3 h5) (7. Nbd2 Qa5! {Avoid 7...Nxd4?? 8.Qa4+!} 8. Qb3 Qb4) 7... Qb6 8. Bxc6+ bxc6 9. Nbd2 (9. O-O Bxf3! 10. Qxf3 (10. gxf3 e6) 10... Qxd4) 9... Qb5 10. Qe2 (10. h3 Bxf3 11. Nxf3 (11. Qxf3 e6 12. Qe2 a5) 11... e6) 10... e6 11. h3 Bxf3 12. Nxf3 a5 {around equal.} *

[Event "2. Alapin 3.c3 d5 4.exd5"]
1. e4 c5 2. Nf3 g6 3. c3 d5 4. exd5 Qxd5 5. d4 Bg7 {Avoid 5...cxd4?! or 5...Nc6?!} 6. Na3 (6. dxc5 Qxc5 7. Be3 Qa5) (6. Be3 cxd4 7. cxd4 Nf6 {and Black plays against an isolated pawn.}) (6. Nbd2 cxd4 7. Bc4 Qd8 8. Nxd4 Nf6 {with a normal position.}) 6... Nf6 {The calmest line. Let's castle!} 7. Bc4 (7. Nb5 {is not dangerous.} Na6) 7... Qe4+ 8. Be3 O-O 9. O-O (9. dxc5 Ng4 10. Qe2 Nxe3 11. Qxe3 Qxe3+ 12. fxe3 Nd7) 9... cxd4 10. Nxd4 Qe5 {Retreating back the queen.} 11. h3 a6 12. Re1 Qc7 13. Qf3 Nbd7 14. Bf4 e5 15. Bh2 Rb8 16. Bb3 b5 *

[Event "3. Accelerated Alapin 2.c3 d5"]
1. e4 c5 2. c3 {White can also try to accelerate their Alapin and play c3 on the second move.} d5 3. exd5 (3. e5 {loses its power, as we don't need g6, Bg7 anymore.} Bf5 4. d4 e6 {with a nice French/Caro position for Black.}) 3... Qxd5 4. d4 g6 5. Na3 Bg7 6. Nb5 Na6 7. Be3 cxd4 8. Bxd4 Nf6 {with a normal position.} 9. Bxa7 Qc6 10. Nf3 O-O 11. Be2 b6! *

[Event "4. Closed Sicilian 2.Nc3 Nc6 3.Bb5 Nd4"]
1. e4 c5 2. Nc3 Nc6 3. Bb5 Nd4 {Not allowing White to take on c6 and double Black's pawns.} 4. Nf3 {A tricky move. White is asking us to take on b5 and give them attacking chances.} (4. Bc4 a6 5. a4 e6 6. Nge2 Nf6 7. O-O d5! 8. exd5 exd5 9. Ba2 (9. Nxd4 cxd4!) 9... Bd6! 10. Nxd4 cxd4 11. Ne2 Bxh2+ 12. Kxh2 Ng4+ 13. Kg3 (13. Kg1 Qh4 14. Re1 Qxf2+ 15. Kh1 Be6 16. d3 g5) 13... h5) 4... a6! 5. Bc4 (5. Bd3 g6 6. Nxd4 cxd4 7. Ne2 d5! 8. c3 (8. e5 Bg7 9. f4 f6!) (8. Nxd4 dxe4!) 8... dxc3 9. bxc3 Bg7 10. Rb1 Rb8 11. O-O dxe4 12. Bxe4 Nf6) (5. Nxd4 cxd4) (5. Ba4 b5 6. Bb3 Nxf3+ 7. Qxf3 c4 8. e5 Rb8) 5... b5! 6. Bd5 (6. Bxf7+ Kxf7 7. Ne5+ (7. Nxd4 cxd4 8. Qh5+ g6 9. Qd5+ e6 10. Qxa8 dxc3) 7... Ke8 8. Qh5+ g6 9. Nxg6 Nf6! 10. Qh4 hxg6 11. Qxh8 Nxc2+ 12. Kd1 Nxa1) 6... Rb8 {and White's bishop is in trouble.} 7. a3 (7. Nxd4 cxd4 8. Ne2 Nf6! {Exploiting White's vulnerable bishop.} 9. Nxd4 (9. Bb3 Nxe4 10. Nxd4 e6 11. O-O Nc5 {Bishop Pair!}) 9... Nxd5 10. exd5 Bb7 11. Qf3 e6 {Bishop Pair!}) 7... e6 8. Ba2 Nxf3+ 9. Qxf3 Bd6 10. d3 Ne7 *

[Event "5. Closed Sicilian 2.Nc3 Nc6 3.Bc4 e6"]
1. e4 c5 2. Nc3 Nc6 3. Bc4 e6 4. Nf3 Nf6! 5. d4 (5. e5 {ends badly for the e-pawn.} Ng4 6. Qe2 Qc7 7. Nb5 Qb8 8. d4 a6 9. Nd6+ Bxd6 10. exd6 Qxd6) 5... d5! 6. exd5 exd5 7. Bb5 Be7 {with a nice IQP as White has wasted a tempo on Bc4-b5.} *

[Event "6. Closed Sicilian 2.Nc3 Nc6 3.g3 g6"]
1. e4 c5 2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. d3 d6 6. f4 (6. Be3 {before f2-f4.} e6 7. Qd2 {planning to exchange the dark-squared bishops in case you move your knight.} Nd4! {Important! The knight attacks the c2 pawn making Bh6 impossible.} 8. Nge2 (8. Nd1 b6) 8... Ne7 9. Bh6 Bxh6 10. Qxh6 Nxc2+) 6... e6 {In the Closed Sicilian we usually develop the knight to e7 to have a better control over the f5 square.} 7. Nf3 Nge7 8. O-O O-O 9. Be3 (9. g4 {we respond with f5! creating resistance.} f5! 10. exf5 (10. gxf5 exf5) 10... exf5) 9... Nd4! {Very important move! Black cannot allow White to play d4 because then the d6 pawn becomes very weak. Avoid 9...a6? 10.d4!} *

[Event "7. Grand Prix Attack 2.Nc3 Nc6 3.f4 e6"]
1. e4 c5 2. Nc3 Nc6 3. f4 {White is preparing for the Grand Prix Attack with Bc4 and Nf3 to follow.} e6 {Our reply! Let's play against Bf1's development.} 4. Nf3 (4. Bc4 {is already an inaccuracy.} Nge7 {and the bishop is in trouble.} 5. d3 d5 6. Bb3 b5 7. Nf3 a6 8. a3 g6 9. Qe2 c4! {Completely neutralizing the Grand Prix attack.}) (4. Bb5 Nge7 {Not allowing White to ruin our pawn structure.} 5. Nf3 a6 6. Bxc6 Nxc6 7. O-O Be7 8. d3 d5 9. e5 (9. Qe1 {This is what people typically play.} O-O 10. Qg3 Nd4) 9... O-O 10. Qe1 f5) (4. g3 g6 5. Bg2 Bg7 6. Nf3 Nge7) 4... d5 5. Bb5 (5. exd5 exd5 6. Bb5 {This version is worse for White because Black can develop the knight to f6.} Nf6) 5... Ne7 6. exd5 Nxd5 {Allowing White to ruin our pawn structure but getting a quicker development.} 7. O-O Be7 8. Bxc6+ {White would have an edge if he managed to block Black's doubled pawns, but they turn out to be quite dynamic.} (8. Ne5 Bd7 9. Bxc6 Bxc6 10. Nxc6 bxc6 11. Qe2 O-O 12. d3 Nxc3 13. bxc3 Bf6 14. Bd2 c4! {Creating tripled pawns.}) 8... bxc6 9. Ne5 (9. d3 c4! {Again.} 10. dxc4 Qb6+ 11. Kh1 Nxc3 12. bxc3 O-O 13. Ne5 c5) 9... c4! {Again! A very important move!} 10. Nxc4 (10. Nxc6 Qb6+) 10... Ba6 11. d3 Nxc3 12. bxc3 Bxc4 13. dxc4 Qb6+ 14. Kh1 O-O {Despite being down a pawn, Black is better. The tripled pawns are going to be an easy target soon.} *`,
  },
  {
    id: 'kid-simplified-colovic-black',
    name: "King's Indian Simplified (GM Colovic)",
    side: 'black',
    description: "GM Colovic's King's Indian Defence Simplified repertoire for Black (Quickstarter + 9 chapters).",
    createdAt: 1735329600004,
    pgn: kingsIndianColovicPgn,
  },
  {
    id: 'gunsberg-four-knights-white',
    name: 'Gunsberg Four Knights (4.a3)',
    side: 'white',
    description: '1.e4 e5 2.Nf3 Nc6 3.Nc3 Nf6 4.a3 Gunsberg Variation + Philidor lines for White.',
    createdAt: 1735329600005,
    pgn: gunsbergPgn,
  },
  {
    id: 'anti-english-black',
    name: 'vs English Opening (1.c4)',
    side: 'black',
    description: 'Black prep vs English Opening: Botvinnik (5.e4), Classic Fianchetto (5.d3), and 5.e3.',
    createdAt: 1735329600006,
    pgn: antiEnglishPgn,
  },
  {
    id: 'vs-french-3bd3-white',
    name: 'vs French Defense (3.Bd3)',
    side: 'white',
    description: 'White prep vs the French Defense (1.e4 e6 2.d4 d5 3.Bd3).',
    createdAt: 1735329600007,
    pgn: vsFrenchPgn,
  },
  {
    id: 'vs-caro-kann-2knights-white',
    name: 'vs Caro-Kann (Two Knights 3.Nc3)',
    side: 'white',
    description: 'White prep vs the Caro-Kann Defense (1.e4 c6 2.Nf3 d5 3.Nc3).',
    createdAt: 1735329600008,
    pgn: vsCaroKannPgn,
  },
];
