// Educated guesses about where an entity would stand on a conflict in filters.js, an issue in issues.js or a historical conflict in history.js when its side is not known.
// Entity pages mark them as guesses. In a result they count like a known side does, but for less.
import { STANCES, isNamed, sidesOf } from './filters.js';
import { ISSUES, ISSUE_GUESSES } from './issues.js';
import { intensity } from './score.js';
import { HISTORY_GUESSES } from './history.js';
import { yearsOf } from './statemap.js';

const set = (s) => new Set(s.split('|'));

const EU = set('Germany|West Germany|France|De Gaulle\'s France|Italy|First Italian Republic|Spain|Portugal|Netherlands|Postwar Netherlands|Belgium|Postwar Belgium|Luxembourg|Postwar Luxembourg|Austria|Postwar Austria|Ireland|Postwar Ireland|Denmark|Postwar Denmark|Sweden|Postwar Sweden|Finland|Kekkonen\'s Finland|Estonia|Latvia|Lithuania|Poland|Czech Republic|Slovakia|Slovenia|Croatia|Hungary|Romania|Bulgaria|Greece|Cyprus|Makarios\'s Cyprus|Malta|Mintoff\'s Malta');
const UK = set('United Kingdom|Postwar Britain|Thatcher\'s Britain|England|Scotland|Wales|Northern Ireland');
const US = set('United States|Reagan\'s USA');
const CANADA = set('Canada|Postwar Canada');
const PACIFIC = set('Australia|New Zealand');
const NEIGHBOURS = set('Norway|Postwar Norway|Iceland|Postwar Iceland|Switzerland|Postwar Switzerland|Greenland|Liechtenstein|Postwar Liechtenstein|Andorra|Postwar Andorra|San Marino|Postwar San Marino|Monaco|Rainier III\'s Monaco');
const WEST = new Set([...EU, ...UK, ...US, ...CANADA, ...PACIFIC, ...NEIGHBOURS]);
const ASIAN_ALLIES = set('Japan|Postwar Shōwa Japan|South Korea|Military-Ruled South Korea|Taiwan');
const LATIN = set('Brazil|Brazilian Military Dictatorship|Argentina|Argentine Junta|Chile|Pinochet\'s Chile|Allende\'s Chile|Uruguay|Paraguay|Stronato Paraguay|Bolivia|Peru|Ecuador|Colombia|Venezuela|Mexico|Guatemala|Honduras|El Salvador|Nicaragua|Sandinista Nicaragua|Costa Rica|Panama|Dominican Republic');
const EAST_BLOC = set('Soviet Union|East Germany|Polish People\'s Republic|Socialist Czechoslovakia|Hungarian People\'s Republic|People\'s Republic of Bulgaria|Socialist Romania|Mongolian People\'s Republic|Castro\'s Cuba|North Vietnam|Socialist Vietnam|Socialist Laos|South Yemen|People\'s Republic of Angola|People\'s Republic of Mozambique|People\'s Republic of the Congo|People\'s Republic of Benin|Derg Ethiopia|Democratic Republic of Afghanistan');
const MAO_AND_AFTER = set('China|Maoist China|Deng\'s China');
const ARAB = set('Saudi Arabia|Kingdom of Hejaz|Jordan|Lebanon|Syria|Iraq|Ba\'athist Iraq|Kingdom of Iraq|Oman|Egypt|Kingdom of Egypt|Nasserist Egypt|Kingdom of Libya|Libyan Jamahiriya|Tunisia|Algeria|Socialist Algeria|Mauritania|Sudan|Nimeiry\'s Sudan|Yemen|South Yemen|Morocco|Kuwait|Qatar|Palestine|Comoros|Djibouti');
const MUSLIM = new Set([...ARAB, ...set('Turkey|Ottoman Empire|Pakistan|Ayub Khan\'s Pakistan|Zia-ul-Haq\'s Pakistan|Afghanistan|Bangladesh|Mujib\'s Bangladesh|Maldives|Malaysia|Brunei|Indonesia|New Order Indonesia|Somalia|Somali Democratic Republic')]);
const TURKIC = set('Turkey|Kemalist Turkey|Ottoman Empire|Azerbaijan|Azerbaijan Democratic Republic|Kazakhstan|Uzbekistan|Kyrgyzstan|Turkmenistan|Alash Autonomy|Kokand Autonomy|Basmachi Movement|Crimean People\'s Republic|Idel-Ural State|Bashkurdistan|Soviet Turkestan');
const CENTRAL_ASIA = set('Kazakhstan|Uzbekistan|Kyrgyzstan|Tajikistan|Turkmenistan');
const INDIA = set('India|Indira Gandhi\'s India');
const PAKISTAN = set('Pakistan|Ayub Khan\'s Pakistan|Zia-ul-Haq\'s Pakistan');
const BALTICS = set('Estonia|Latvia|Lithuania');
const ISRAEL = set('Israel|Labor Zionist Israel');
const WHITES = set('Kolchak\'s Russia|Denikin\'s South Russia|Wrangel\'s Crimea|Yudenich\'s Northwest|Northern Region|Komuch|Don Host|Orenburg Host|Semyonov\'s Transbaikal|Priamurye Government|West Russian Army|Transcaspian Government');
const USSR = set('Soviet Union|Soviet Russia|Stalin\'s USSR|Donetsk-Krivoy Rog Republic|Far Eastern Republic|Russian Empire');
const LEFT_RUSSIA = set('Russian Republic|Komuch');

// One entry per conflict. `left`, `right` and `none` are names ('Party/Country' when parties share a name) and go first.
// `rule` covers everybody else: 'left', 'right' or nothing, from the place `p`, the 20 axes `v`, and whether they were around after 1945 (`late`).
export const GUESSES = {
  'israel-palestine': {
    left: 'Theodor Herzl|Moses Hess|Winston Churchill|David Lloyd George|Woodrow Wilson|Warren G. Harding|Calvin Coolidge|Herbert Hoover|Franklin D. Roosevelt|Helen Keller|Tomáš Garrigue Masaryk|Paul-Henri Spaak|Robert Menzies|Hannah Arendt|Mohammad Reza Pahlavi|Pahlavi Iran|Rastakhiz Party|Amir-Abbas Hoveyda|Hendrik Verwoerd|Apartheid South Africa|National Party/Apartheid South Africa|Democratic Alliance|Inkatha Freedom Party|Paul Kagame|Rwanda|Rwandan Patriotic Front|Kagamism|Azerbaijan|Ilham Aliyev|Heydar Aliyev|New Azerbaijan Party|Kataeb Party|Bharatiya Janata Party|Bharatiya Jana Sangh|Shiv Sena|Hindutva|Guatemala|Paraguay|Honduras|Micronesia|Nauru|Palau|Marshall Islands|Papua New Guinea|Fiji|Volodymyr Zelenskyy|Christian Nationalism|Christian Conservatism|Reaganism|Atlanticism|Bolsonarism|Objectivism|Fusionism|American Dynamism|Compassionate Conservatism|Tea Party Movement|Goldwater Conservatism|Supply-Side Conservatism|Murray Bookchin|Jean-Paul Sartre|Simone de Beauvoir|Michel Foucault|Theodor W. Adorno|W. E. B. Du Bois|Sun Yat-sen|Anastasio Somoza García|Mobutu Sese Seko|Zaire|Félix Houphouët-Boigny|Paul Biya|Cameroon|Cameroon People\'s Democratic Movement|Hastings Banda|Malawi|Zambia|DR Congo|South Sudan|Sudan People\'s Liberation Movement|Kenya|United Democratic Alliance|François Duvalier|Paulo Guedes|Carlos Menem|Menemism|Lee Kuan Yew|Colorado Party/Uruguay|Jamaica Labour Party|Shirley Chisholm|Tage Erlander|Willy Brandt|Willem Drees|Lester B. Pearson|Marine Le Pen|Cameronism|Sarkozysm|Berlusconism|Nixonism|Adenauerism|Black Conservatism|Straussianism|Bidenomics|Conservatarianism',
    right: 'Mahatma Gandhi|Karl Kautsky|Vladimir Lenin|Leon Trotsky|Ibn Saud|Hussein bin Ali|M. N. Roy|Jawaharlal Nehru|Indira Gandhi|Indira Gandhi\'s India|Indian National Congress|Communist Party of India (Marxist)|Communist Party of India (Marxist–Leninist)|E. M. S. Namboodiripad|Charu Majumdar|Ram Manohar Lohia|Nkrumah\'s Ghana|Kwame Nkrumah|Ujamaa Tanzania|Julius Nyerere|Revolutionary Burkina Faso|Sékou Touré\'s Guinea|Amin\'s Uganda|Mugabe\'s Zimbabwe|Zimbabwe|ZANU–PF|Frantz Fanon|Amílcar Cabral|C. L. R. James|Namibia|SWAPO|Pan Africanist Congress|Francis|Aga Khan IV|Scottish National Party|Plaid Cymru|Social Democratic and Labour Party|Basque Nationalist Party|Islamic Socialism|Islamic Democracy|Maoism|Marxism-Leninism|Trotskyism|Guevarism|Sankarism|Nkrumaism|Ujamaa|Cabralism|Eco-Socialism|Degrowth|Degrowth Communism|New Left|Liberation Theology|Left-Wing Populism|Left-Wing Nationalism|Irish Socialist Republicanism|Anarcho-Communism|Autonomism|Socialism of the 21st Century|Democratic Socialism|Queer Anarchism|Plurinationalism|Ecological Leninism|Communalism|Bundism|General Jewish Labour Bund|Rafael Correa|Republican Left of Catalonia|Makarios III|Makarios\'s Cyprus|Giulio Andreotti|Bettino Craxi|Georges Pompidou|Valéry Giscard d\'Estaing|Bertrand Russell|James Connolly|Dolores Ibárruri|Josip Broz Tito|Yugoslavia|Edvard Kardelj|Titoism|José Mujica|Zayed bin Sultan Al Nahyan|Seretse Khama|Ernesto Geisel|Kohei Saito|Abimael Guzmán|Shining Path|Gonzaloism|Brazil|Mexico|Morena|Venezuela|Vietnam|Communist Party of Vietnam|Nigeria|Senegal|PASTEF|Guinea|Gambia|Chad|Mali|Niger|Burkina Faso|Mozambique|FRELIMO|Angola|MPLA|Guinea-Bissau|African Party for the Independence of Guinea and Cape Verde|African Party for the Independence of Cape Verde|Movement for the Liberation of São Tomé and Príncipe|Fretilin|Convention People\'s Party|Japanese Communist Party|Barbados|Jamaica|People\'s National Party|Guyana|People\'s Progressive Party|Belize|People\'s United Party|Jimmy Carter|Marhaenism|Black Liberation|Intersectional Feminism|Abolition Democracy|Alter-Globalism|Fanonism|Pan-Africanism|Kreiskyism|Bennism|Sandinismo|Xi Jinping Thought|Revolutionary Nationalism|Miguel Serrano',
    none: 'United Arab Emirates|Bahrain|Anwar Sadat|Hosni Mubarak|Abdel Fattah el-Sisi|National Democratic Party/Egypt|Kurdistan Workers\' Party|Democratic Union Party|Kurdistan Democratic Party|Patriotic Union of Kurdistan|Peoples\' Equality and Democracy Party|Walter Benjamin|Golden Dawn|Meretz|Franco Freda|Licio Gelli|Jean Thiriart|Ordine Nuovo|Italian Social Movement|Nick Fuentes|Kanye West|Tucker Carlson|Steven Anderson|Alain de Benoist|Ron Paul|Rand Paul|Thomas Massie|Justin Raimondo|Dave Smith|Murray Rothbard|Lew Rockwell|Tom Woods|Francisco Franco|Socialist Romania|Nicolae Ceaușescu|Hans-Hermann Hoppe|Kenan Evren|Turgut Özal|Ernst Bloch|Max Horkheimer|Vladimír Mečiar|Greenland|Inuit Ataqatigiit|Edward Heath|Wernher von Braun|Konstantinos Karamanlis|Emmanuel Macron|Renaissance|Mark Carney|Juan Carlos I|Luís Montenegro|Social Democratic Party/Portugal|United Kingdom|England|Australia|Colombia|Carl Bildt|Dwight D. Eisenhower|George H. W. Bush|Max Shachtman|Socialist Party of America|Clement Attlee|Tommy Douglas|Imre Nagy|Alexander Dubček|Mikhail Gorbachev|Mohammed bin Salman|Hassan II|Mustafa Kemal Atatürk|Technocracy Inc.|Conspiracy of Fire Nuclei|Progressive Slovakia|Hugo de Garis|Mao Yushi|Jacque Fresco|Guy Debord|Martin Luther King Jr.|Rosa Parks|Ralph Abernathy|Fannie Lou Hamer|Eldridge Cleaver|Mississippi Freedom Democratic Party|Lowndes County Freedom Organization|Raza Unida Party|George Lincoln Rockwell|J. B. Stoner|John Kasper|Asa Earl Carter|Robert Shelton|Samuel Bowers|American Nazi Party|National States\' Rights Party|United Klans of America|Bolivia',
    rule: ({ p, v, late, kind }) => {
      if (MUSLIM.has(p) || ((late || kind !== 'leader') && (EAST_BLOC.has(p) || MAO_AND_AFTER.has(p)))) return 'right'; // early Soviet thinkers are not their state
      if (!late || !(WEST.has(p) || LATIN.has(p))) return;
      if (v.econ <= 28 && v.regime <= 85) return 'right';
      if (v.econ >= 55 && v.force >= 45 && v.regime <= 60) return 'left';
    },
  },
  'russia-ukraine': {
    left: 'Nikolai II|Pyotr Stolypin|Sergei Witte|Vladimir Purishkevich|Ivan Ilyin|Alexander Kerensky|Pavel Milyukov|Peter Struve|Nikolai Ustryalov|Vasily Shulgin|Felix Dzerzhinsky|Joseph Stalin|Semyon Budyonny|Mikhail Frunze|Artyom|Leonid Brezhnev|Roman von Ungern-Sternberg|Ungern\'s Mongolia|Union of the Russian People|Union of October 17|Constitutional Democratic Party/Russian Republic|Communist Party of the Soviet Union|Black Hundredism|White Movement|Stolypinism|Kadet Liberalism|Smenovekhism|National Bolshevism|Ungernism|Stalinism|Gerhard Schröder|Silvio Berlusconi|Rumen Radev|Janusz Korwin-Mikke|Matteo Salvini|Jean Thiriart|Reconquête|Vlaams Belang|Greek Solution|Golden Dawn|Freedom and Direct Democracy|Communist Party of Bohemia and Moravia|Alliance for Social Justice and Economic Reason|Alliance for the Union of Romanians|Bulgarian Socialist Party|Serbia|Socialist Party of Serbia|Serbian Progressive Party|Bidzina Ivanishvili|Georgian Dream|Hugo Chávez|Cuba|Castro\'s Cuba|Fidel Castro|Communist Party of Cuba|China|Xi Jinping|Chinese Communist Party|Zimbabwe|ZANU–PF|Central African Republic|Sudan|Equatorial Guinea|Teodoro Obiang|Min Aung Hlaing|Myanmar|Kim Jong Il|Kim Il Sung|Workers\' Party of Korea|Hezbollah|Houthis|Muammar Gaddafi|Libyan Jamahiriya|Juche|Vladimír Mečiar|Movement for Socialism|Nikola Pašić|Kingdom of Serbia|uMkhonto weSizwe Party|East Germany|Walter Ulbricht|Socialist Unity Party of Germany|People\'s Republic of Bulgaria|Bulgarian Communist Party|Mongolian People\'s Republic|Yumjaagiin Tsedenbal|Khorloogiin Choibalsan|Vasily Blyukher|Ernst Niekisch|Nikola I|David Duke|Mugabeism|Left Conservatism|Xi Jinping Thought|Khomeinism',
    right: 'Józef Piłsudski|Second Polish Republic|Polish Socialist Party|Carl Gustaf Emil Mannerheim|Pehr Evind Svinhufvud|White Finland|Interwar Finland|Konstantin Päts|Jaan Tõnisson|Kārlis Ulmanis|Antanas Smetona|Early Estonia|Early Latvia|Early Lithuania|Päts\'s Estonia|Ulmanis\'s Latvia|Smetona\'s Lithuania|Latvian Farmers\' Union|Lithuanian Nationalist Union|Noe Zhordania|Menshevik Georgia|Social Democratic Party of Georgia|Anton Luckievich|Belarusian People\'s Republic|Belarusian Socialist Assembly|Noman Çelebicihan|Crimean People\'s Republic|Milliy Firqa|Pavlo Skoropadskyi|Vyacheslav Lypynsky|Hetmanate of Skoropadsky|Ukrainian Democratic-Agrarian Party|Hetmanism|Danylo Terpylo|Kholodny Yar Republic|Yurii Hlushko|Green Ukraine|Georg Elfvengren|North Ingria|Luka Bych|Kuban People\'s Republic|Sadri Maksudi Arsal|Idel-Ural State|Zeki Velidi Togan|Bashkurdistan|Mustafa Shokay|Kokand Autonomy|Tapa Tchermoeff|Mountain Republic|Mykola Skrypnyk|Borotbists|Borotbism|Nestor Makhno|Makhnovshchina|Leon Trotsky|Ion Inculeț|Moldavian Democratic Republic|Dzhokhar Dudayev|Zviad Gamsakhurdia|Yegor Gaidar|Union of Right Forces|Yabloko|Grigory Yavlinsky|Imre Nagy|Alexander Dubček|Winston Churchill|Neoconservatism|Liberal Internationalism|European Federalism|Liberal Democracy|Macronism|Reaganism|Democratic Party/United States|Barack Obama|Kosovo|Albania|North Macedonia|Montenegro|Democratic Party of Socialists of Montenegro|Vetëvendosje|Democratic Party of Kosovo|Democratic Party of Albania|Socialist Party of Albania|Party of Democratic Action|Kakha Bendukidze|Eduard Shevardnadze|Daniel Noboa|Javier Milei|Guatemala|Lech Wałęsa|Erich Ludendorff|Karl I|Franjo Tuđman|Tsakhiagiin Elbegdorj|John Paul II|Singapore|Lee Hsien Loong|People\'s Action Party|Japanese Communist Party|VMRO-DPMNE|Semilla|Costa Rica|Bahamas|Ghana|Ivory Coast|Jamaica|Barbados|Antigua and Barbuda|Samoa|Tonga|Trinidad and Tobago|Suriname|Grenada|Botswana|Kenya|Malawi|Zambia|Liberia|Philippines|Panama|Uruguay|Dominican Republic|Fiji|Palau|Micronesia|Marshall Islands|Cameronism|Abeism|Flat-Tax Liberalism|Conservatarianism',
    none: 'Donald Trump|JD Vance|Elon Musk|Robert F. Kennedy Jr.|Ron DeSantis|Republican Party/United States|Marine Le Pen|National Rally|Jean-Luc Mélenchon|France Unbowed|Hungary|Andrej Babiš|ANO|Jobbik|Sławomir Mentzen|Confederation Liberty and Independence|Václav Klaus|Slovakia|Bulgaria|Communist Party of Greece|Portuguese Communist Party|Workers\' Party of Belgium|Lega|Five Star Movement|Giuseppe Conte|Boris Savinkov|Jair Bolsonaro|Santiago Carrillo|Swiss People\'s Party|Janez Janša|Franco Freda|Guillaume Faye|Alain de Benoist|Jordan Peterson|Noam Chomsky|Daniel Hannan|Mikhail Gorbachev|Nikita Khrushchev|Charles de Gaulle|Constantine I|Murray Rothbard|Walter Block|Justin Amash|John Stossel|Robert Higgs|Robert LeFevre|Samuel Edward Konkin III|Peter Schiff|Gary Johnson|Jo Jorgensen|Libertarian Party|Dorothy Day|Ammon Hennacy|Urho Kekkonen|Kekkonen\'s Finland|Ma Ying-jeou|Conspiracy of Fire Nuclei|Progressive Party of Working People|Sanseitō|Estonian Centre Party|Jesús Huerta de Soto|Andreas Papandreou|Dom Mintoff|Berlusconism',
    rule: ({ p, v, late, kind }) => {
      if (WHITES.has(p) && !LEFT_RUSSIA.has(p)) return 'left';
      if (USSR.has(p) && kind === 'state') return 'left';
      if (!late) return;
      if (US.has(p) || CANADA.has(p) || PACIFIC.has(p)) return v.world <= 60 && v.econ >= 30 && v.regime <= 45 ? 'right' : undefined;
      if ((EU.has(p) || UK.has(p) || NEIGHBOURS.has(p)) && v.world <= 72 && v.econ >= 24 && v.regime <= 55) return 'right';
      if (p === 'Ukraine' || p === 'Moldova' || ((p === 'Japan' || p === 'Taiwan') && v.econ >= 35)) return 'right';
    },
  },
  'china-taiwan': {
    left: 'Li Dazhao|Puyi|Joseph Stalin|Soviet Union|Stalin\'s USSR|Iran|Serbia|Serbian Progressive Party|Zimbabwe|Mugabe\'s Zimbabwe|Eritrea|Isaias Afwerki|People\'s Front for Democracy and Justice|Ethiopia|Prosperity Party|Sudan|Tanzania|Chama Cha Mapinduzi|Republic of the Congo|Congolese Party of Labour|Uganda|National Resistance Movement|Equatorial Guinea|Teodoro Obiang|Democratic Party of Equatorial Guinea|Burkina Faso|Mali|Niger|Central African Republic|Sri Lanka|Mahinda Rajapaksa|Sri Lanka Podujana Peramuna|Janatha Vimukthi Peramuna|Maldives|Bangladesh|Djibouti|Myanmar|Min Aung Hlaing|Union Solidarity and Development Party|Ba\'athist Syria|Hugo Chávez|Evo Morales|Movement for Socialism|Fidel Castro|Castro\'s Cuba|Solomon Islands|Kiribati|Nauru|Viktor Orbán|Orbán\'s Hungary|Robert Fico|Gennady Zyuganov|Communist Party of the Russian Federation|Aleksandr Dugin|Ramzan Kadyrov|Workers Party of Britain|Maoism|Marxism-Leninism|Juche|Naxalism|Nepal|Communist Party of Nepal (Maoist Centre)|Communist Party of Nepal (Unified Marxist–Leninist)|Algeria|South African Communist Party|Economic Freedom Fighters|African National Congress|Communist Party USA|Communist Party of Vietnam|W. E. B. Du Bois|Rodrigo Duterte|Paul Biya|Cameroon|Angola|MPLA|Mozambique|FRELIMO|Gabon|Guinea|Chad|DR Congo|Dominica|Venezuela|Mugabeism|Lukashenkoism|Soviet Patriotism',
    right: 'Three Principles of the People|Nationalist China|Taiwan People\'s Party|Alfredo Stroessner|Stronato Paraguay|Stroessnerism|Colorado Party/Stronato Paraguay|Somocism|Anastasio Somoza Debayle|Apartheid South Africa|Hendrik Verwoerd|National Party/Apartheid South Africa|Ngo Dinh Diem|South Vietnam|Cần Lao Party|Military-Ruled South Korea|Syngman Rhee|Park Chung-hee|Neoconservatism|Reaganism|Goldwater Conservatism|McCarthyism|Birchism|Atlanticism|Liberal Internationalism|Liberal Democracy|Independent Tibet|Ronald Reagan|Kosovo|Czech Pirate Party|Václav Havel|Donald Trump|Trumpism|Republican Party/United States|Rafael Trujillo|Efraín Ríos Montt|Jorge Rafael Videla|J. Edgar Hoover|Hastings Banda|Ian Smith|Rhodesia|François Duvalier|Duvalierist Haiti|Semilla|People\'s United Party|Cameronism|Abeism|Bidenomics|Conservatarianism',
    none: 'Richard Nixon|Henry Kissinger|Jimmy Carter|Elon Musk|Bill Clinton|Ma Ying-jeou|Kuomintang/Taiwan|Emmanuel Macron|Mao Yushi|Gerhard Schröder|Mongolia|George H. W. Bush|Gerald Ford|Noam Chomsky|Yasuhiro Nakasone|Kakuei Tanaka|Komeito|Social Democratic Party of Switzerland|Andrej Babiš|Helmut Schmidt|Helmut Kohl|Angela Merkel|Olaf Scholz|Jensen Huang|Steve Jobs|Bill Gates|Edward Heath|Georges Pompidou|De Gaulle\'s France|Charles de Gaulle|Nick Fuentes|Steven Anderson|Mark Carney|ANO|Leo Varadkar|Ireland|Postwar Luxembourg|Islamic Renaissance Party of Tajikistan|Hugo de Garis|Robert Schuman',
    rule: ({ p, v, late }) => {
      if (MAO_AND_AFTER.has(p) || CENTRAL_ASIA.has(p)) return 'left';
      if (!late) return;
      if (US.has(p) && v.econ >= 35 && v.force >= 45) return 'right';
      if ((BALTICS.has(p) || ['Czech Republic', 'Japan', 'Postwar Shōwa Japan'].includes(p)) && v.econ >= 35 && v.regime <= 45) return 'right';
      if ((UK.has(p) || CANADA.has(p) || PACIFIC.has(p)) && v.econ >= 55 && v.regime <= 45) return 'right';
      if (EU.has(p) && v.econ >= 60 && v.world <= 40 && v.regime <= 25) return 'right';
    },
  },
  koreas: {
    left: 'Vladimir Lenin|Nikita Khrushchev|Leonid Brezhnev|Stalinism|Marxism-Leninism|Maoism|Fidel Castro|Che Guevara|Cuba|Castro\'s Cuba|Communist Party of Cuba|Walter Ulbricht|Nicolae Ceaușescu|Mugabe\'s Zimbabwe|Huey P. Newton|Black Panther Party|Iran|Ruhollah Khomeini|Eritrea|Isaias Afwerki|Equatorial Guinea|Teodoro Obiang|Ho Chi Minh|Communist Party of the Soviet Union|Communist Party of the Russian Federation|Gennady Zyuganov|Aleksandr Dugin|Ramzan Kadyrov|Liberal Democratic Party of Russia|Laos|Lao People\'s Revolutionary Party|Pol Pot|Democratic Kampuchea|Muammar Gaddafi|Libyan Jamahiriya|Nicaragua|Daniel Ortega|Sandinista National Liberation Front|Idi Amin|Workers Party of Britain|George Galloway|Communist Party of Greece|Hugo Chávez|Socialist Unity Party of Germany|Romanian Communist Party|Bulgarian Communist Party|Polish United Workers\' Party|Chinese Communist Party|Burkina Faso|Ibrahim Traoré|Belaya Rus|W. E. B. Du Bois|Dolores Ibárruri|Soviet Patriotism',
    right: 'Winston Churchill|Franklin D. Roosevelt|Chiang Kai-shek|Haile Selassie|Ethiopian Empire|Thailand|Philippines|Colombia|Reaganism|McCarthyism|Birchism|Atlanticism|Liberal Democracy|Liberal Internationalism|South Vietnam|Ngo Dinh Diem|Israel|Ukraine|Volodymyr Zelenskyy|Apartheid South Africa|Turkey|Democrat Party/Turkey|Singapore|Lee Kuan Yew|Lee Kuan Yew\'s Singapore|Javier Milei|Jair Bolsonaro|Developmental Dictatorship|J. Edgar Hoover|Bhumibol Adulyadej|Sarit Thanarat|Prem Tinsulanonda|Ferdinand Marcos|Marcos Philippines|Georgios Papadopoulos|Greek Military Junta|José Figueres Ferrer|Emílio Garrastazu Médici|Lee Hsien Loong|Goh Chok Tong|Goh Keng Swee|People\'s Action Party|Liberal Party/Philippines|Nacionalista Party|Nixonism|Yoshida Doctrine|Abeism|Koizumism',
    none: 'Donald Trump|Trumpism|Republican Party/United States|Imre Nagy|Alexander Dubček|Mikhail Gorbachev|Ernst Bloch|Victor Glushkov|Kim Gu|Mao Yushi|Hua Guofeng|Democratic Republic of Afghanistan|Murray Rothbard|Walter Block|Robert Higgs|Robert LeFevre|Samuel Edward Konkin III|Ron Paul|Dave Smith|Justin Raimondo|Tom Woods|Lew Rockwell|Hans-Hermann Hoppe|Dorothy Day|Ammon Hennacy|Alliance for Social Justice and Economic Reason|Enver Hoxha|Hoxhaist Albania|Party of Labour of Albania|Hoxhaism|Malcolm X',
    rule: ({ p, v, late, kind }) => {
      if ((late || kind !== 'leader') && (MAO_AND_AFTER.has(p) || EAST_BLOC.has(p))) return 'left';
      if (late && (WEST.has(p) || ASIAN_ALLIES.has(p)) && v.econ >= 26 && v.regime <= 60) return 'right';
    },
  },
  'armenia-azerbaijan': {
    left: 'William Ewart Gladstone|Jean Jaurès|Woodrow Wilson|Wilson\'s USA|Georges Clemenceau|Eleftherios Venizelos|Kurdistan Workers\' Party|Peoples\' Equality and Democracy Party|Democratic Union Party|Iran|India|Ba\'athist Syria|Arab Socialist Ba\'ath Party|Syrian Social Nationalist Party|Ted Cruz|Joe Biden|Chuck Schumer|Bernie Sanders|Democratic Party/United States|Francis|Vatican City|Golden Dawn|Uruguay|Luxembourg|Vladimir Zhirinovsky|Pavel Milyukov|Nikolai II|Viktor Yanukovych|Christian Nationalism|Vivek Ramaswamy|Geert Wilders|Party for Freedom|Vlaams Belang|Kataeb Party',
    right: 'Mustafa Kemal Atatürk|Ismail Gasprinsky|Noman Çelebicihan|Jadidism|Özalism|Israel|Benjamin Netanyahu|Likud|Ukraine|Volodymyr Zelenskyy|Fidesz|Party of Democratic Action|Bosnia and Herzegovina|Alija Izetbegović|Talaat Pasha|Afghanistan|Milliy Firqa|Alexander Lukashenko|Jamaat-e-Islami|Malaysia|Kemalism',
    none: 'Soviet Turkestan|Turar Ryskulov|Alain Badiou|Albert Camus|Michel Foucault|Hungary|The Invisible Committee|Workers of the Night|Bonnot Gang|Yann LeCun|Raël|Guy Debord|Gilles Deleuze|Jacques Derrida|Jean-Paul Sartre|Simone de Beauvoir|Alain de Benoist|Henri Lefebvre|Daniel Bensaïd|Alain Krivine|Olivier Besancenot|Conspiracy of Fire Nuclei',
    rule: ({ p, v, late }) => {
      if (TURKIC.has(p) || PAKISTAN.has(p)) return 'right';
      if (p === 'Greece' || p === 'Cyprus' || (p === 'France' && late && v.regime <= 60)) return 'left';
    },
  },
  'india-pakistan': {
    left: 'Soviet Union|Leonid Brezhnev|Nikita Khrushchev|Communist Party of the Soviet Union|Russia|Vladimir Putin|United Russia|Bhutan|Jigme Singye Wangchuck|Mauritius|Afghanistan|Abdul Ghani Baradar|Armenia|Nikol Pashinyan|Civil Contract|Cyprus|Greece|France|Emmanuel Macron|Independent Tibet|Likud|Ariel Sharon|Swatantra Liberalism|Lohiaism|Josip Broz Tito|Geert Wilders|Manmohanomics|Nehruvian Socialism',
    right: 'Aga Khan III|Saudi Arabia|Malaysia|Malaysian Islamic Party|Prosperous Justice Party|Muslim Brotherhood|Islamic Democracy|Islamic Socialism|Turgut Özal|Kenan Evren|Dwight D. Eisenhower|Gerald Ford|Nationalist Movement Party|Welfare Party|Democrat Party/Turkey|Mohammad Reza Pahlavi|Pahlavi Iran|New Azerbaijan Party|Heydar Aliyev|Deng Xiaoping|Erdoğanism|Dengism|Maoism|Qatar|Hamad bin Khalifa Al Thani|North Korea',
    none: 'Mahatma Gandhi|C. Rajagopalachari|Charu Majumdar|Communist Party of India (Marxist–Leninist)|Naxalism|Mufaddal Saifuddin|Mao Yushi',
    rule: ({ p }) => {
      if (INDIA.has(p)) return 'left';
      if (PAKISTAN.has(p) || MAO_AND_AFTER.has(p)) return 'right';
    },
  },
  'us-iran': {
    left: 'Reaganism|Ronald Reagan|Reagan\'s USA|George H. W. Bush|Margaret Thatcher|Thatcherism|Amir-Abbas Hoveyda|Pahlavism|Reza Shah|Saudi Arabia|Mohammed bin Salman|United Arab Emirates|Mohamed bin Zayed Al Nahyan|Bahrain|Kuwait|Jordan|Morocco|Hassan II|Anwar Sadat|Albania|Democratic Party of Albania|Socialist Party of Albania|Kosovo|Ukraine|Volodymyr Zelenskyy|Servant of the People|American Dynamism|Atlanticism|Christian Nationalism|Christian Conservatism|Mileism|Compassionate Conservatism|Palmer Luckey|Alex Karp|Yesh Atid|Israeli Labor Party|Shas|Otzma Yehudit|Menachem Begin|Yitzhak Rabin|Shimon Peres|Daniel Noboa|Nayib Bukele|Guatemala|Paraguay|Panama|Honduras|Kataeb Party|Kurdistan Democratic Party|Democratic Party/United States|Joe Biden|Hillary Clinton|Chuck Schumer|Nancy Pelosi|Viktor Orbán|Orbán\'s Hungary|Fidesz|Ilham Aliyev|Azerbaijan|Ferdinand Marcos|Marcos Philippines|Carlos Menem|Menemism|Democratic Action|Copei|Cameronism|Sarkozysm|Berlusconism|Bidenomics|Conservatarianism|Kahanism|Meir Kahane',
    right: 'Ali Shariati|China|Xi Jinping|Chinese Communist Party|North Korea|Kim Jong Un|Workers\' Party of Korea|Alexander Lukashenko|Belaya Rus|United Russia|Communist Party of the Russian Federation|Gennady Zyuganov|Liberal Democratic Party of Russia|Vladimir Zhirinovsky|Ramzan Kadyrov|Aleksandr Dugin|Duginism|Putinism|Castroism|Bolivarianism|Socialism of the 21st Century|Third-Worldism|Communist Party of Cuba|Fidel Castro|Castro\'s Cuba|Islamic Dawa Party|Iraq|Syrian Social Nationalist Party|Movement for Socialism|Zimbabwe|ZANU–PF|Algeria|Gaza (Hamas)|Palestine|Muammar Gaddafi|Libyan Jamahiriya|Juche|Min Aung Hlaing|Burkina Faso|Ibrahim Traoré|Mali|Niger|Economic Freedom Fighters|Yemen|Venezuela|Soviet Patriotism',
    none: 'Ron Paul|Rand Paul|Thomas Massie|Dave Smith|Justin Raimondo|Tom Woods|Lew Rockwell|Justin Amash|Murray Rothbard|Walter Block|Hans-Hermann Hoppe|Tucker Carlson|Candace Owens|Nick Fuentes|Kanye West|Robert F. Kennedy Jr.|Libertarian Party|Barack Obama|Ireland|Spain|Robert Higgs|Robert LeFevre|Samuel Edward Konkin III|Jean Thiriart|Franco Freda|Olof Palme|Samuel P. Huntington|Constitution Party|Asmongold|Ross Ulbricht|Steven Anderson|Hugo de Garis|Dario Amodei',
    rule: ({ p, v, late }) => {
      if (!late) return;
      if (ISRAEL.has(p)) return 'left';
      if ((US.has(p) || UK.has(p) || CANADA.has(p) || PACIFIC.has(p)) && v.econ >= 45 && v.force >= 48 && v.regime <= 80) return 'left';
      if ((BALTICS.has(p) || ['Poland', 'Czech Republic', 'Germany', 'Denmark', 'Netherlands', 'Japan', 'South Korea', 'Italy'].includes(p)) && v.econ >= 50 && v.force >= 45 && v.regime <= 60) return 'left';
      if (LATIN.has(p) && v.econ >= 65 && v.force >= 50) return 'left';
    },
  },
  'us-eu': {
    left: 'Theodore Roosevelt|Henry Ford|Joseph McCarthy|McCarthyism|Birchism|Paleoconservatism|Christian Nationalism|American Dynamism|Patriot Movement|Mileism|Bolsonarism|Bukelism|Nayib Bukele|Jair Bolsonaro|Liberal Party/Brazil|José Antonio Kast|Republican Party/Chile|Daniel Noboa|María Corina Machado|Argentina|El Salvador|Nuevas Ideas|Benjamin Netanyahu|Likud|Israel|Andrej Babiš|ANO|Freedom and Direct Democracy|Sławomir Mentzen|Confederation Liberty and Independence|Janusz Korwin-Mikke|Korwinism|Václav Klaus|Klausism|UK Independence Party|Trussonomics|Jacob Rees-Mogg|Daniel Hannan|Conservative People\'s Party of Estonia|Greek Solution|Reconquête|Illiberal Democracy|National Populism|Mateusz Morawiecki|Andrzej Duda|Swiss People\'s Party|Pauline Hanson\'s One Nation|People\'s Party of Canada|Warren G. Harding|Alliance of Independent Social Democrats|Vente Venezuela|Democratic Unionist Party|Techno-Nationalism|Carlos Menem|Paulo Guedes|Welfare Chauvinism',
    right: 'Giuseppe Mazzini|Tomáš Garrigue Masaryk|Alcide De Gasperi|Konrad Adenauer|Charles de Gaulle|De Gaulle\'s France|Gaullism|Georges Pompidou|Union for the New Republic|Jean Thiriart|Alain de Benoist|Guillaume Faye|Nouvelle Droite|Archeofuturism|Harry S. Truman|Dwight D. Eisenhower|John F. Kennedy|Democratic Party/United States|Multilateralism|Liberal Internationalism|Green Politics|Social Democracy|Social Liberalism|Social Market Economy|Christian Democracy|Green Liberalism|Nordic Model|Social Partnership|Norway|Iceland|Switzerland|Ukraine|Volodymyr Zelenskyy|Servant of the People|European Solidarity|Moldova|Maia Sandu|Party of Action and Solidarity|Scottish National Party|Plaid Cymru|Scotland|Wales|Keir Starmer|Liberal Party/Canada|Eurocommunism|Slovenia|Albania|Montenegro|North Macedonia|Kosovo|Danish People\'s Party|Gustav Stresemann|Walter Eucken|Cameronism|Celtic Tiger Model',
    none: 'Reagan\'s USA|Robert Fico|Smer|Giorgia Meloni|Brothers of Italy|Marine Le Pen|Jordan Bardella|National Rally|Margaret Thatcher|Boris Johnson|Conservative Party/United Kingdom|Tony Benn|Rumen Radev|Bulgaria|Slovakia|Italy|Czech Republic|Bitcoin Maximalism|Ludwig Wittgenstein|Friedrich Hayek|Henry Kissinger|Richard Nixon|Communist Party of Greece|Golden Dawn|Franco Freda|Ordine Nuovo|Vladimír Mečiar|Peter Thiel|Alex Karp|Ron Paul|Justin Raimondo|Dave Smith|Thomas Massie|Hans-Hermann Hoppe|Candace Owens|Kanye West|Steven Anderson|Samuel P. Huntington|Tupac Shakur|Pierre Poilievre|Sweden Democrats|Finns Party|Dorothy Day|Ammon Hennacy|Sun Ra|Timothy Leary|Conspiracy of Fire Nuclei|Progressive Party of Working People|Jesús Huerta de Soto|Mexico',
    rule: ({ p, v, late }) => {
      if (!late) return;
      if (US.has(p)) return v.world >= 72 && v.econ >= 50 ? 'left' : v.world <= 40 && v.econ >= 25 && v.econ <= 55 && v.regime <= 30 ? 'right' : undefined;
      if (EU.has(p) && v.world <= 50 && v.econ >= 22 && v.regime <= 45) return 'right';
      if (EU.has(p) && v.world >= 85 && v.econ >= 60) return 'left';
      if ((UK.has(p) || CANADA.has(p) || NEIGHBOURS.has(p)) && v.world <= 38 && v.econ >= 25 && v.econ <= 70 && v.regime <= 35) return 'right';
    },
  },
};
// Names on a known side in filters.js who were gone before the conflict began: their page calls it a guess too.
export const EARLY = {
  'israel-palestine': 'Ber Borochov',
  'russia-ukraine': 'Symon Petliura|Mykhailo Hrushevsky|Volodymyr Vynnychenko|Yevhen Petrushevych|Stepan Bandera|Ukrainian People\'s Republic|West Ukrainian People\'s Republic|Ukrainian Socialist-Revolutionary Party|Ukrainian Social Democratic Labour Party|National Bolshevik Party',
  'us-iran': 'Pahlavi Iran|Rastakhiz Party',
  'us-eu': 'Robert Schuman|Jean Monnet|Paul-Henri Spaak|Jacques Delors',
};

const LEAN = { left: 30, right: 70 }; // milder than a known side, which is 0 or 100

/** Where `x` belongs in place and time: `near` enough to the conflicts to guess about, `late`, around after 1945, around at the `time` of the World Wars, or a state of `today`. */
function setting(x) {
  if (x.era) return { kind: 'leader', p: x.place, near: ['early20', 'coldwar', 'post1991'].includes(x.era), late: ['coldwar', 'post1991'].includes(x.era), time: x.era === 'early20' };
  if (x.family) return { kind: 'ideology', near: true, late: true };
  const p = x.country ?? x.of ?? x.name, kind = x.country ? 'party' : 'state';
  const end = (x.country ? x.historical && !x.years.endsWith('–') : x.kind === 'historical') ? yearsOf({ regime: x.regime ?? x.years })?.[1] ?? 0 : Infinity;
  return { kind, p, near: end >= 1900, late: end > 1945, time: end >= 1914 && end < 1950, today: kind === 'state' && end === Infinity };
}

// Keyed by the vector, which a ranked copy of an entry shares with it; applyReligion can change the religion, and that changes guesses.
const cache = new WeakMap();

/** Where `x` stands on every conflict and issue: `scores` as on an axis (50: no clear side) and `guesses`, the ids of those where that is only a guess. */
export function stancesOf(x) {
  const known = cache.get(x.vector);
  if (known && known.religion === x.religion) return known.stances;
  const scores = sidesOf(x), guesses = new Set(), at = setting(x);
  const named = (names = '') => isNamed(names, x);
  const country = x.of && x.of !== 'United States' && { name: x.of }; // a region goes with its country, except very traditional ones on issues; US states make many of their own laws
  for (const { id, sides } of STANCES) {
    const g = GUESSES[id] ?? ISSUE_GUESSES[id] ?? HISTORY_GUESSES[id];
    let side;
    if (scores[id] !== 50) side = named(EARLY[id]) && (scores[id] ? 'right' : 'left');
    else if (named(g.none)) continue;
    else if (named(g.left)) side = 'left';
    else if (named(g.right)) side = 'right';
    else if (country && !(ISSUE_GUESSES[id] && x.vector.social >= 85) && sides.some((names) => isNamed(names, country))) side = isNamed(sides[0], country) ? 'left' : 'right';
    else if (HISTORY_GUESSES[id] ? at.time || at.late || g.born?.includes(x.era) : at.near || ISSUE_GUESSES[id]) side = g.rule({ ...at, v: x.vector, faith: x.religion }); // conflicts are too new for ancient people, issues are not
    if (side) { scores[id] = LEAN[side]; guesses.add(id); }
  }
  const stances = { scores, guesses };
  if (x.vector) cache.set(x.vector, { religion: x.religion, stances });
  return stances;
}

/** Where somebody stands on the issues they take a side on, 0 (progressive) to 100 (conservative), for the compass: an entity's known sides, without guesses, or the `stances` of a person. */
export function issuesOf(x) {
  const { scores, guesses } = x.slug ? stancesOf(x) : { scores: Object.fromEntries(STANCES.map((c, k) => [c.id, x.stances?.[k] ?? 50])), guesses: new Set() };
  return ISSUES.filter((c) => !guesses.has(c.id)).map((c) => scores[c.id]).filter((v) => intensity(v) !== 'Balanced');
}
