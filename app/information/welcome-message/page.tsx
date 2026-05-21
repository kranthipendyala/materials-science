import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getInformationPages, toSpeakerPhoto } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';
import { PLACEHOLDER } from '@/lib/dummy-data';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'welcome-message',
    canonical: '/information/welcome-message',
    fallbackTitle: 'Welcome Message',
    fallbackDescription: 'A welcome message from the conference organizers and keynote speakers.',
  });
}

const fallbackWelcomeMessages = [
  {
    image: PLACEHOLDER.speaker,
    name: 'Daryle Wane',
    designation: 'Materials Science Consultant, United States',
    title: '10th Edition of International Conference on Materials Science and Engineering | Singapore',
    message:
      'It is my great pleasure to welcome you to attend the session entitled "Charting in The Clinical Setting: SOAP, COWs & AI & Beyond!" The importance of documenting care/treatment in the clinical setting is a universal core element for all healthcare practitioners. By examining best practices used to document healthcare, we will be able to foster understanding. By looking at past practices and frameworks, we will hopefully build on the future to advance health outcomes. This session will provide an opportunity for participants to gain knowledge of expectations of charting documentation utilizing evidence-based resources.',
  },
  {
    image: PLACEHOLDER.speaker,
    name: 'Nina Beaman',
    designation: 'Aspen University, United States',
    title: 'Welcome to ICMSE 2027, Singapore',
    message:
      'I am so honored to welcome you to the session on Post COVID Sequelae. While many may think we have all survived the COVID pandemic, thousands of patients struggle not only with the biological sequelae but also the emotional sequelae of having their concerns dismissed by healthcare professionals. This session will explore the very real consequences of sequelae that follow a COVID infection, treatments that can be offered, and how to be sensitive to the needs of these patients and their families. Participants will distinguish between the use of the term "Post COVID Sequelae" and "Long COVID" and the damage that use of the term "Long COVID" can cause.',
  },
];

export default async function WelcomeMessagePage() {
  const infoPages = await getInformationPages();
  const cmsMessages = infoPages?.welcome_messages && infoPages.welcome_messages.length > 0
    ? [...infoPages.welcome_messages].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0))
    : null;

  return (
    <>
      <PageBanner
        title="Welcome Message"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Welcome Message' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">
              <div className="faq">
                <div className="">
                  {cmsMessages
                    ? cmsMessages.map((msg, index) => (
                        <div className="message-box p-20 bg-message" key={index}>
                          <div className="row">
                            <div className="heading m-b-20">
                              <h3 className="text-center" style={{ color: '#FFF', marginBottom: '5px' }}> Welcome Message </h3>
                            </div>
                          </div>

                          <div className="welcome-inner">
                            <div className="row">
                              <div className="col-md-4">
                                <div className="message-image">
                                  <img src={toSpeakerPhoto(msg.photo)} alt="Materials Science Conferences" className="img-responsive" />
                                </div>
                                <div className="m-t-10 text-center">
                                  <div className="titel-info">
                                    <p>
                                      {msg.sincerely || 'Yours Sincerely'}<br />
                                      {msg.speaker_name},<br />
                                      {msg.affiliation}
                                    </p>
                                  </div>
                                </div>
                              </div>
                              <div className="col-md-8">
                                <div className="text">
                                  <h1>{msg.title || msg.alttitle}</h1>
                                  <div style={{ textAlign: 'justify' }} dangerouslySetInnerHTML={{ __html: msg.description }} />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    : fallbackWelcomeMessages.map((msg, index) => (
                        <div className="message-box p-20 bg-message" key={index}>
                          <div className="row">
                            <div className="heading m-b-20">
                              <h3 className="text-center" style={{ color: '#FFF', marginBottom: '5px' }}> Welcome Message </h3>
                            </div>
                          </div>

                          <div className="welcome-inner">
                            <div className="row">
                              <div className="col-md-4">
                                <div className="message-image">
                                  <img src={msg.image} alt="Materials Science Conferences" className="img-responsive" />
                                </div>
                                <div className="m-t-10 text-center">
                                  <div className="titel-info">
                                    <p>
                                      Yours Sincerely<br />
                                      {msg.name},<br />
                                      {msg.designation}
                                    </p>
                                  </div>
                                </div>
                              </div>
                              <div className="col-md-8">
                                <div className="text">
                                  <h1>{msg.title}</h1>
                                  <p style={{ textAlign: 'justify' }}>{msg.message}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/information/welcome-message" title="Welcome Message" breadcrumbTitle="Welcome Message" />
    </>
  );
}
